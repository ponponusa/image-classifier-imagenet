/**
 * SqueezeNet ONNX 画像分析器
 *
 * @description ONNX Model ZooのSqueezeNetモデルを使用した軽量画像分類
 */

import { OnnxBaseAnalyzer, type OnnxModelConfig } from './onnx-base-analyzer.js';

/**
 * SqueezeNet ONNX アナライザークラス
 */
export class SqueezeNetOnnxAnalyzer extends OnnxBaseAnalyzer {
  protected modelName = 'SqueezeNet';
  protected modelVersion = '1.3';

  // ONNX Model Zoo の SqueezeNet モデル URL
  private static readonly MODEL_URL =
    'https://github.com/onnx/models/raw/main/validated/vision/classification/squeezenet/model/squeezenet1.1-7.onnx';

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
    return SqueezeNetOnnxAnalyzer.MODEL_URL;
  }

  /**
   * 分析器の名前を取得
   *
   * @returns {string} 分析器の名前
   */
  getName(): string {
    return 'SqueezeNetOnnxAnalyzer';
  }
}
