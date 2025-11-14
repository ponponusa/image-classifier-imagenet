/**
 * TensorFlow.js MobileNet V2 画像分析器
 */
import '../utils/tensorflow-polyfill.js';
import { MobileNetAnalyzer } from './mobilenet-analyzer.js';

export class MobileNetV2Analyzer extends MobileNetAnalyzer {
  protected modelUrl =
    'https://tfhub.dev/google/tfjs-model/imagenet/mobilenet_v2_100_224/classification/3/default/1';
  protected modelName = 'MobileNet V2';
}
