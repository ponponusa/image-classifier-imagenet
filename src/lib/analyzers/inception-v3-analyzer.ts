/**
 * TensorFlow.js Inception V3 画像分析器
 */
import '../utils/tensorflow-polyfill.js';
import { MobileNetAnalyzer } from './mobilenet-analyzer.js';

export class InceptionV3Analyzer extends MobileNetAnalyzer {
  protected modelUrl =
    'https://tfhub.dev/google/tfjs-model/imagenet/inception_v3/classification/3/default/1';
  protected modelName = 'Inception V3';
}
