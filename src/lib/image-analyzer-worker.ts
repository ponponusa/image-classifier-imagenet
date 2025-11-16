/**
 * 画像分析ワーカースレッド
 * C++側のメモリを確実に解放するため、分析処理を別スレッドで実行
 */

import { parentPort, workerData } from 'worker_threads';
import { getAnalyzer } from './analyzers/factory.js';

interface WorkerData {
  imagePath: string;
  analyzerType: string;
}

interface WorkerResult {
  success: boolean;
  data?: {
    predictedClass: string;
    confidence: number;
    runtime: 'tensorflow' | 'onnx';
    modelName: string;
    modelVersion: string | null;
  };
  error?: string;
}

async function analyzeImage(): Promise<void> {
  try {
    const { imagePath, analyzerType } = workerData as WorkerData;

    // アナライザーを取得
    const analyzer = getAnalyzer(
      analyzerType as
        | 'mock'
        | 'mobilenet'
        | 'mobilenet-v2'
        | 'inception-v3'
        | 'squeezenet-onnx'
        | 'mobilenet-v2-onnx'
        | 'resnet50-onnx'
    );

    // 分析実行
    await analyzer.initialize();
    const analysis = await analyzer.analyze(imagePath);
    await analyzer.cleanup();

    // 結果を親スレッドに送信
    const result: WorkerResult = {
      success: true,
      data: {
        predictedClass: analysis.predictedClass,
        confidence: analysis.confidence,
        runtime: analyzer.getRuntime(),
        modelName: analyzer.getName(),
        modelVersion: analyzer.getModelVersion() ?? null,
      },
    };

    parentPort?.postMessage(result);
  } catch (error) {
    // エラーを親スレッドに送信
    const result: WorkerResult = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };

    parentPort?.postMessage(result);
  }
}

// ワーカー開始
analyzeImage();
