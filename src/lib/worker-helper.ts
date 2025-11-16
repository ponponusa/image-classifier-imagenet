/**
 * ワーカースレッドを使用した画像分析ヘルパー
 */

import { Worker } from 'worker_threads';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface AnalysisResult {
  predictedClass: string;
  confidence: number;
  runtime: 'tensorflow' | 'onnx';
  modelName: string;
  modelVersion: string | null;
}

/**
 * ワーカースレッドで画像を分析
 * C++側のメモリを確実に解放するため、ワーカー終了時にOSが強制回収
 */
export function analyzeWithWorker(
  imagePath: string,
  analyzerType: string
): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    let workerPath: string;
    const workerOptions: {
      workerData: { imagePath: string; analyzerType: string };
      execArgv?: string[];
    } = {
      workerData: {
        imagePath,
        analyzerType,
      },
    };

    // 1. ビルド済みワーカーを探す (dist/worker/)
    const builtWorkerPath = join(process.cwd(), 'dist/worker/image-analyzer-worker.js');

    // 2. Astroビルド後のパス (dist/server/chunks/)
    const astroWorkerPath = join(__dirname, 'image-analyzer-worker.js');

    // 3. 開発環境のソース (.ts)
    const devWorkerPath = join(__dirname, 'image-analyzer-worker.ts');

    console.log('[Worker] Checking paths:');
    console.log('[Worker]   cwd:', process.cwd());
    console.log('[Worker]   __dirname:', __dirname);
    console.log(
      '[Worker]   builtWorkerPath:',
      builtWorkerPath,
      'exists:',
      existsSync(builtWorkerPath)
    );
    console.log(
      '[Worker]   astroWorkerPath:',
      astroWorkerPath,
      'exists:',
      existsSync(astroWorkerPath)
    );
    console.log('[Worker]   devWorkerPath:', devWorkerPath, 'exists:', existsSync(devWorkerPath));

    if (existsSync(builtWorkerPath)) {
      // 本番環境：ビルド済みワーカーを使用
      workerPath = builtWorkerPath;
      console.log('[Worker] Using built worker');
    } else if (existsSync(astroWorkerPath)) {
      // Astroビルド後の環境
      workerPath = astroWorkerPath;
      console.log('[Worker] Using astro worker');
    } else if (existsSync(devWorkerPath)) {
      // 開発環境：tsx で TypeScript を実行
      workerPath = devWorkerPath;
      workerOptions.execArgv = ['--import', 'tsx/esm'];
      console.log('[Worker] Using dev worker with tsx');
    } else {
      throw new Error('Worker file not found');
    }

    const worker = new Worker(workerPath, workerOptions);

    // タイムアウト設定（60秒）
    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error('Worker timeout after 60 seconds'));
    }, 60000);

    worker.on('message', (result: { success: boolean; data?: AnalysisResult; error?: string }) => {
      clearTimeout(timeout);
      worker.terminate(); // メモリ解放のため即座に終了

      if (result.success && result.data) {
        resolve(result.data);
      } else {
        reject(new Error(result.error || 'Worker analysis failed'));
      }
    });

    worker.on('error', (error) => {
      clearTimeout(timeout);
      worker.terminate();
      reject(error);
    });

    worker.on('exit', (code) => {
      clearTimeout(timeout);
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });
  });
}
