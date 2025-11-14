/**
 * MobileNet V2 ONNX 画像分析器
 *
 * @description ONNX Model ZooのMobileNet V2モデルを使用した画像分類
 */

import { OnnxBaseAnalyzer, type OnnxModelConfig } from './onnx-base-analyzer.js';

/**
 * MobileNet V2 ONNX アナライザークラス
 */
export class MobileNetV2OnnxAnalyzer extends OnnxBaseAnalyzer {
  protected modelName = 'MobileNet V2';
  protected modelVersion = '2.0-onnx';

  // ONNX Model Zoo の MobileNet V2 モデル URL
  private static readonly MODEL_URL =
    'https://github.com/onnx/models/raw/main/validated/vision/classification/mobilenet/model/mobilenetv2-12.onnx';

  constructor(config: OnnxModelConfig = {}) {
    super({
      inputSize: 224,
      mean: [0.485, 0.456, 0.406],
      std: [0.229, 0.224, 0.225],
      ...config,
    });
  }

  /**
   * モデルURLを取得
   *
   * @returns {string} モデルのURL
   */
  protected getModelUrl(): string {
    return MobileNetV2OnnxAnalyzer.MODEL_URL;
  }

  /**
   * 分析器の名前を取得
   *
   * @returns {string} 分析器の名前
   */
  getName(): string {
    return 'MobileNetV2OnnxAnalyzer';
  }
}
