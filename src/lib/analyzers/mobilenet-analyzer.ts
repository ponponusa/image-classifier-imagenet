/**
 * TensorFlow.js MobileNet 画像分析器
 *
 * @description 事前学習済みMobileNetを使用した実用的な画像分類
 */

import { BaseAnalyzer, type AnalysisResult, type AnalyzerConfig } from './base-analyzer.js';
import { validateImagePath, isSupportedImageFormat } from '../utils/image-preprocessor.js';

/**
 * MobileNet分析器クラス
 */
export class MobileNetAnalyzer extends BaseAnalyzer {
  private model: unknown = null;

  constructor(config: AnalyzerConfig = {}) {
    super(config);
  }

  /**
   * 分析器を初期化
   *
   * @returns {Promise<void>}
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      // TensorFlow.jsバックエンドを先にロード
      await import('@tensorflow/tfjs-node');

      // MobileNetを動的にロード
      const mobilenet = await import('@tensorflow-models/mobilenet');

      // MobileNetモデルをロード
      // version: 1 (より高速) または 2 (より高精度)
      // alpha: 0.25, 0.5, 0.75, 1.0 (モデルサイズと精度のトレードオフ)
      this.model = await mobilenet.load({
        version: 2,
        alpha: 1.0,
      });

      this.initialized = true;
    } catch (error) {
      throw new Error(
        `MobileNetの初期化に失敗しました: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * 画像を分析
   *
   * @param {string} imagePath 画像ファイルのパス
   * @returns {Promise<AnalysisResult>} 分析結果
   */
  async analyze(imagePath: string): Promise<AnalysisResult> {
    if (!this.initialized || !this.model) {
      throw new Error('MobileNetが初期化されていません');
    }

    // 画像検証
    if (!validateImagePath(imagePath)) {
      throw new Error(`画像ファイルが見つかりません: ${imagePath}`);
    }

    if (!isSupportedImageFormat(imagePath)) {
      throw new Error(`サポートされていない画像形式です: ${imagePath}`);
    }

    try {
      // 画像を読み込み
      const sharp = await import('sharp');
      const imageBuffer = await sharp
        .default(imagePath)
        .resize(224, 224)
        .removeAlpha()
        .raw()
        .toBuffer();

      // TensorFlow.jsのテンソルに変換
      const tf = await import('@tensorflow/tfjs-node');
      const imageTensor = tf.tensor3d(new Uint8Array(imageBuffer), [224, 224, 3]);

      // 分類実行
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const predictions = await (this.model as any).classify(imageTensor);

      // テンソルをクリーンアップ
      imageTensor.dispose();

      if (!predictions || predictions.length === 0) {
        throw new Error('分類結果が取得できませんでした');
      }

      // 結果を整形
      const { topK = 5 } = this.config;
      const topPredictions = predictions.slice(0, topK).map((pred: unknown) => ({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        class: (pred as any).className,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        confidence: Math.round((pred as any).probability * 100) / 100,
      }));

      return {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        predictedClass: (predictions[0] as any).className,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        confidence: Math.round((predictions[0] as any).probability * 100) / 100,
        topPredictions,
        metadata: {
          analyzer: 'mobilenet',
          version: 2,
          alpha: 1.0,
        },
      };
    } catch (error) {
      throw new Error(
        `画像分析中にエラーが発生しました: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * リソースをクリーンアップ
   *
   * @returns {Promise<void>}
   */
  async cleanup(): Promise<void> {
    if (this.model) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.model as any).dispose?.();
      this.model = null;
    }
    this.initialized = false;
  }

  /**
   * 分析器の名前を取得
   *
   * @returns {string} 分析器の名前
   */
  getName(): string {
    return 'MobileNetAnalyzer';
  }
}
