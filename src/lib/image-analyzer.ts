/**
 * 画像分析モジュール
 *
 * @description TensorFlow.js を使用した画像分類を行う
 */

import * as tf from '@tensorflow/tfjs-node';
import {
  loadImage,
  expandBatchDim,
  validateImagePath,
  isSupportedImageFormat,
  getImageInfo,
} from './utils/image-preprocessor.js';

/**
 * 画像分析結果
 */
export interface AnalysisResult {
  predictedClass: string;
  confidence: number;
  imagePath: string;
  fileName: string;
  fileSize: number;
  analyzedAt: string;
}

/**
 * クラスラベル
 * ImageNet の一部のクラスを使用（簡易版）
 */
const CLASS_LABELS = [
  'cat',
  'dog',
  'bird',
  'fish',
  'horse',
  'car',
  'airplane',
  'ship',
  'truck',
  'bicycle',
];

/**
 * 画像分析エラー
 */
export class ImageAnalysisError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageAnalysisError';
  }
}

/**
 * 画像分析クラス
 */
export class ImageAnalyzer {
  private model: tf.LayersModel | null = null;

  /**
   * モデルを初期化
   *
   * @description 簡易的なCNNモデルを作成（実際のプロジェクトでは事前学習済みモデルを使用）
   * @returns {Promise<void>}
   */
  async initialize(): Promise<void> {
    if (this.model) {
      return;
    }

    // 簡易的なCNNモデルを作成
    // 実際のプロジェクトではMobileNetなどの事前学習済みモデルを使用
    const model = tf.sequential();

    model.add(
      tf.layers.conv2d({
        inputShape: [224, 224, 3],
        filters: 32,
        kernelSize: 3,
        activation: 'relu',
      })
    );
    model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
    model.add(
      tf.layers.conv2d({
        filters: 64,
        kernelSize: 3,
        activation: 'relu',
      })
    );
    model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
    model.add(tf.layers.flatten());
    model.add(
      tf.layers.dense({
        units: 128,
        activation: 'relu',
      })
    );
    model.add(
      tf.layers.dense({
        units: CLASS_LABELS.length,
        activation: 'softmax',
      })
    );

    model.compile({
      optimizer: 'adam',
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy'],
    });

    this.model = model;
  }

  /**
   * 画像を分析
   *
   * @param {string} imagePath 画像ファイルのパス
   * @returns {Promise<AnalysisResult>} 分析結果
   * @throws {ImageAnalysisError} 画像の読み込みまたは分析に失敗した場合
   */
  async analyze(imagePath: string): Promise<AnalysisResult> {
    // バリデーション
    if (!validateImagePath(imagePath)) {
      throw new ImageAnalysisError(`画像ファイルが存在しないか、読み取れません: ${imagePath}`);
    }

    if (!isSupportedImageFormat(imagePath)) {
      throw new ImageAnalysisError(`サポートされていない画像形式です: ${imagePath}`);
    }

    // モデルの初期化
    if (!this.model) {
      await this.initialize();
    }

    try {
      // 画像情報を取得
      const imageInfo = await getImageInfo(imagePath);

      // 画像を読み込んでテンソルに変換
      let imageTensor: tf.Tensor3D | null = null;
      let batchedTensor: tf.Tensor4D | null = null;
      let predictions: tf.Tensor | null = null;

      try {
        imageTensor = await loadImage(imagePath, {
          width: 224,
          height: 224,
          normalize: true,
        });

        // バッチ次元を追加
        batchedTensor = expandBatchDim(imageTensor);

        // 予測実行
        predictions = this.model!.predict(batchedTensor) as tf.Tensor;
        const predictionData = await predictions.data();

        // 最大値のインデックスを取得
        const maxIndex = predictionData.indexOf(Math.max(...predictionData));
        const confidence = predictionData[maxIndex];

        return {
          predictedClass: CLASS_LABELS[maxIndex],
          confidence: Number(confidence.toFixed(4)),
          imagePath: imageInfo.path,
          fileName: imageInfo.fileName,
          fileSize: imageInfo.fileSize,
          analyzedAt: new Date().toISOString(),
        };
      } finally {
        // テンソルをクリーンアップ
        if (imageTensor) imageTensor.dispose();
        if (batchedTensor) batchedTensor.dispose();
        if (predictions) predictions.dispose();
      }
    } catch (error) {
      if (error instanceof ImageAnalysisError) {
        throw error;
      }
      throw new ImageAnalysisError(
        `画像分析中にエラーが発生しました: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * モデルを破棄
   *
   * @returns {void}
   */
  dispose(): void {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
  }
}

/**
 * グローバルな画像分析インスタンス
 */
let globalAnalyzer: ImageAnalyzer | null = null;

/**
 * グローバルな画像分析インスタンスを取得
 *
 * @description シングルトンパターンで画像分析インスタンスを管理
 * @returns {ImageAnalyzer} 画像分析インスタンス
 */
export function getImageAnalyzer(): ImageAnalyzer {
  if (!globalAnalyzer) {
    globalAnalyzer = new ImageAnalyzer();
  }
  return globalAnalyzer;
}
