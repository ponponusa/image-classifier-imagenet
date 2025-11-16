/**
 * ワーカースレッドを使用した画像分析ヘルパー
 */

import { Worker } from 'worker_threads';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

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
    const workerPath = join(__dirname, 'image-analyzer-worker.js');

    const worker = new Worker(workerPath, {
      workerData: {
        imagePath,
        analyzerType,
      },
    });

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
