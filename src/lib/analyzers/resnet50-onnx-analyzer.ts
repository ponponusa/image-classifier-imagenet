/**
 * ResNet-50 ONNX 画像分析器
 *
 * @description ONNX Model ZooのResNet-50モデルを使用した高精度画像分類
 */

import { OnnxBaseAnalyzer, type OnnxModelConfig } from './onnx-base-analyzer.js';

/**
 * ResNet-50 ONNX アナライザークラス
 */
export class ResNet50OnnxAnalyzer extends OnnxBaseAnalyzer {
  protected modelName = 'ResNet-50';
  protected modelVersion = '1.0';

  // ONNX Model Zoo の ResNet-50 モデル URL
  private static readonly MODEL_URL =
    'https://github.com/onnx/models/raw/main/validated/vision/classification/resnet/model/resnet50-v2-7.onnx';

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
    return ResNet50OnnxAnalyzer.MODEL_URL;
  }

  /**
   * 分析器の名前を取得
   *
   * @returns {string} 分析器の名前
   */
  getName(): string {
    return 'ResNet50OnnxAnalyzer';
  }
}
