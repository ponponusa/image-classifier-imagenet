/**
 * クライアント側画像分析モジュール
 *
 * @description ONNX Runtime Webを使用してブラウザ上で画像分析を実行
 * CDN経由で読み込まれたグローバルな `ort` オブジェクトを使用
 */

import imageNetLabels from './analyzers/imagenet-labels.json';

/**
 * ONNX Runtimeの初期化を待つ
 */
function waitForOnnxRuntime(): Promise<void> {
  return new Promise((resolve, reject) => {
    // すでにロード済みの場合
    if (typeof window !== 'undefined' && window.ort) {
      resolve();
      return;
    }

    // 最大10秒待つ
    const timeout = setTimeout(() => {
      reject(new Error('ONNX Runtime failed to load within 10 seconds'));
    }, 10000);

    // 100msごとにチェック
    const checkInterval = setInterval(() => {
      if (typeof window !== 'undefined' && window.ort) {
        clearTimeout(timeout);
        clearInterval(checkInterval);
        resolve();
      }
    }, 100);
  });
}

export type ClientAnalyzerType = 'squeezenet-onnx' | 'mobilenet-v2-onnx' | 'resnet50-onnx';

interface AnalysisProgress {
  stage: 'loading' | 'preprocessing' | 'inference' | 'complete';
  progress: number;
  message: string;
}

interface AnalysisResult {
  predictedClass: string;
  confidence: number;
  topClasses: Array<{ label: string; confidence: number }>;
  processingTime: number;
}

/**
 * モデル設定
 */
const MODEL_CONFIGS: Record<
  ClientAnalyzerType,
  {
    url: string;
    inputSize: number;
    mean: number[];
    std: number[];
    name: string;
  }
> = {
  'squeezenet-onnx': {
    url: '/models/squeezenet1.1-7.onnx',
    inputSize: 224,
    mean: [0.485, 0.456, 0.406],
    std: [0.229, 0.224, 0.225],
    name: 'SqueezeNet',
  },
  'mobilenet-v2-onnx': {
    url: '/models/mobilenetv2-12.onnx',
    inputSize: 224,
    mean: [0.485, 0.456, 0.406],
    std: [0.229, 0.224, 0.225],
    name: 'MobileNetV2',
  },
  'resnet50-onnx': {
    url: '/models/resnet50-v2-7.onnx',
    inputSize: 224,
    mean: [0.485, 0.456, 0.406],
    std: [0.229, 0.224, 0.225],
    name: 'ResNet-50',
  },
};

/**
 * 画像を前処理してテンソルに変換
 */
async function preprocessImage(
  file: File,
  inputSize: number,
  mean: number[],
  std: number[],
  onProgress?: (progress: AnalysisProgress) => void
): Promise<ort.Tensor> {
  onProgress?.({
    stage: 'preprocessing',
    progress: 30,
    message: '画像を読み込んでいます...',
  });

  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.src = e.target?.result as string;
    };

    img.onload = () => {
      try {
        onProgress?.({
          stage: 'preprocessing',
          progress: 50,
          message: '画像を変換しています...',
        });

        // Canvasで画像をリサイズ
        const canvas = document.createElement('canvas');
        canvas.width = inputSize;
        canvas.height = inputSize;
        const ctx = canvas.getContext('2d')!;

        // アスペクト比を保ちながら中央クロップ
        const scale = Math.max(inputSize / img.width, inputSize / img.height);
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        const x = (inputSize - scaledWidth) / 2;
        const y = (inputSize - scaledHeight) / 2;

        ctx.drawImage(img, x, y, scaledWidth, scaledHeight);

        // ピクセルデータを取得
        const imageData = ctx.getImageData(0, 0, inputSize, inputSize);
        const { data } = imageData;

        // RGB形式に変換し、正規化
        const float32Data = new Float32Array(3 * inputSize * inputSize);

        for (let i = 0; i < inputSize * inputSize; i++) {
          const r = data[i * 4] / 255.0;
          const g = data[i * 4 + 1] / 255.0;
          const b = data[i * 4 + 2] / 255.0;

          // 正規化 (mean, stdを使用)
          float32Data[i] = (r - mean[0]) / std[0];
          float32Data[inputSize * inputSize + i] = (g - mean[1]) / std[1];
          float32Data[inputSize * inputSize * 2 + i] = (b - mean[2]) / std[2];
        }

        // ONNXテンソルに変換 (NCHW形式: [1, 3, H, W])
        const tensor = new ort.Tensor('float32', float32Data, [1, 3, inputSize, inputSize]);

        onProgress?.({
          stage: 'preprocessing',
          progress: 70,
          message: '前処理が完了しました',
        });

        resolve(tensor);
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error('画像の読み込みに失敗しました'));
    };

    reader.onerror = () => {
      reject(new Error('ファイルの読み込みに失敗しました'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * クライアント側で画像分析を実行
 */
export async function analyzeImageOnClient(
  file: File,
  analyzerType: ClientAnalyzerType,
  onProgress?: (progress: AnalysisProgress) => void
): Promise<AnalysisResult> {
  const startTime = performance.now();

  const config = MODEL_CONFIGS[analyzerType];
  if (!config) {
    throw new Error(`Unsupported analyzer type: ${analyzerType}`);
  }

  try {
    // 0. ONNX Runtimeの初期化を待つ
    onProgress?.({
      stage: 'loading',
      progress: 5,
      message: 'ONNX Runtimeを初期化しています...',
    });
    await waitForOnnxRuntime();

    // 1. モデルのロード
    onProgress?.({
      stage: 'loading',
      progress: 10,
      message: `${config.name} モデルを読み込んでいます...`,
    });

    const session = await ort.InferenceSession.create(config.url, {
      executionProviders: ['wasm'],
    });

    onProgress?.({
      stage: 'loading',
      progress: 20,
      message: 'モデルの読み込みが完了しました',
    });

    // 2. 画像の前処理
    const inputTensor = await preprocessImage(
      file,
      config.inputSize,
      config.mean,
      config.std,
      onProgress
    );

    // 3. 推論実行
    onProgress?.({
      stage: 'inference',
      progress: 80,
      message: '画像を分析しています...',
    });

    const feeds: Record<string, ort.Tensor> = {};
    feeds[session.inputNames[0]] = inputTensor;

    const results = await session.run(feeds);

    // 4. 結果の解析
    onProgress?.({
      stage: 'inference',
      progress: 90,
      message: '結果を処理しています...',
    });

    const outputData = results[session.outputNames[0]].data as Float32Array;

    // Softmax適用
    const expScores = Array.from(outputData).map((x) => Math.exp(x));
    const sumExp = expScores.reduce((a, b) => a + b, 0);
    const probabilities = expScores.map((x) => x / sumExp);

    // Top-5クラスを取得
    const topIndices = probabilities
      .map((prob, idx) => ({ prob, idx }))
      .sort((a, b) => b.prob - a.prob)
      .slice(0, 5);

    const topClasses = topIndices.map(({ prob, idx }) => ({
      label: imageNetLabels[idx] || `Class ${idx}`,
      confidence: prob,
    }));

    const processingTime = performance.now() - startTime;

    onProgress?.({
      stage: 'complete',
      progress: 100,
      message: '分析が完了しました',
    });

    return {
      predictedClass: topClasses[0].label,
      confidence: topClasses[0].confidence,
      topClasses,
      processingTime,
    };
  } catch (error) {
    console.error('Client-side analysis error:', error);
    throw new Error(error instanceof Error ? error.message : 'クライアント側分析に失敗しました');
  }
}
