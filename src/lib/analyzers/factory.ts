/**
 * 画像分析器ファクトリー
 *
 * @description 複数の分析器実装を管理し、環境変数や設定に基づいて適切な分析器を提供
 */

import type { BaseAnalyzer } from './base-analyzer.js';
import { MockAnalyzer } from './mock-analyzer.js';
import { MobileNetAnalyzer } from './mobilenet-analyzer.js';
import { MobileNetV2Analyzer } from './mobilenet-v2-analyzer.js';
import { InceptionV3Analyzer } from './inception-v3-analyzer.js';
import { SqueezeNetOnnxAnalyzer } from './squeezenet-onnx-analyzer.js';
import { MobileNetV2OnnxAnalyzer } from './mobilenet-v2-onnx-analyzer.js';
import { ResNet50OnnxAnalyzer } from './resnet50-onnx-analyzer.js';

/**
 * 利用可能な分析器タイプ
 */
export type AnalyzerType =
  | 'mock'
  | 'mobilenet'
  | 'mobilenet-v2'
  | 'inception-v3'
  | 'squeezenet-onnx'
  | 'mobilenet-v2-onnx'
  | 'resnet50-onnx';

/**
 * 分析器レジストリ
 */
const analyzerRegistry: Record<AnalyzerType, new () => BaseAnalyzer> = {
  mock: MockAnalyzer,
  mobilenet: MobileNetAnalyzer,
  'mobilenet-v2': MobileNetV2Analyzer,
  'inception-v3': InceptionV3Analyzer,
  'squeezenet-onnx': SqueezeNetOnnxAnalyzer,
  'mobilenet-v2-onnx': MobileNetV2OnnxAnalyzer,
  'resnet50-onnx': ResNet50OnnxAnalyzer,
};

/**
 * デフォルトの分析器タイプを取得
 *
 * @returns {AnalyzerType} 分析器タイプ
 */
export function getDefaultAnalyzerType(): AnalyzerType {
  // 環境変数から取得
  const envType = process.env.ANALYZER_TYPE;
  if (envType && isValidAnalyzerType(envType)) {
    return envType;
  }

  // NODE_ENVに基づいて決定
  // 本番環境ではMobileNet、開発/テスト環境ではMockを使用
  const nodeEnv = process.env.NODE_ENV || 'development';
  return nodeEnv === 'production' ? 'mobilenet' : 'mock';
}

/**
 * 分析器タイプの妥当性を検証
 *
 * @param {string} type 分析器タイプ
 * @returns {boolean} 有効な分析器タイプかどうか
 */
function isValidAnalyzerType(type: string): type is AnalyzerType {
  return type in analyzerRegistry;
}

/**
 * 分析器インスタンスを取得
 *
 * @param {AnalyzerType} [type] 分析器タイプ (省略時はデフォルト)
 * @returns {BaseAnalyzer} 分析器インスタンス
 */
export function getAnalyzer(type?: AnalyzerType): BaseAnalyzer {
  const analyzerType = type ?? getDefaultAnalyzerType();

  if (!isValidAnalyzerType(analyzerType)) {
    throw new Error(`Unknown analyzer type: ${analyzerType}`);
  }

  const AnalyzerClass = analyzerRegistry[analyzerType];
  return new AnalyzerClass();
}

/**
 * 分析器のキャッシュ
 */
let cachedAnalyzer: BaseAnalyzer | null = null;
let cachedAnalyzerType: AnalyzerType | null = null;

/**
 * キャッシュされた分析器インスタンスを取得
 *
 * @description 同じタイプの分析器を再利用することで初期化コストを削減
 * @param {AnalyzerType} [type] 分析器タイプ (省略時はデフォルト)
 * @returns {BaseAnalyzer} 分析器インスタンス
 */
export function getCachedAnalyzer(type?: AnalyzerType): BaseAnalyzer {
  const analyzerType = type ?? getDefaultAnalyzerType();

  // キャッシュが存在し、タイプが一致する場合は再利用
  if (cachedAnalyzer && cachedAnalyzerType === analyzerType) {
    return cachedAnalyzer;
  }

  // 新しい分析器を作成してキャッシュ
  cachedAnalyzer = getAnalyzer(analyzerType);
  cachedAnalyzerType = analyzerType;

  return cachedAnalyzer;
}

/**
 * キャッシュされた分析器をクリア
 *
 * @returns {Promise<void>}
 */
export async function clearCachedAnalyzer(): Promise<void> {
  if (cachedAnalyzer) {
    if (typeof cachedAnalyzer.cleanup === 'function') {
      await cachedAnalyzer.cleanup();
    }
    cachedAnalyzer = null;
    cachedAnalyzerType = null;
  }
}

/**
 * 利用可能な分析器タイプのリストを取得
 *
 * @returns {AnalyzerType[]} 分析器タイプのリスト
 */
export function getAvailableAnalyzers(): AnalyzerType[] {
  return Object.keys(analyzerRegistry) as AnalyzerType[];
}

/**
 * 分析器の情報を取得
 *
 * @param {AnalyzerType} type 分析器タイプ
 * @returns {object} 分析器の情報
 */
export function getAnalyzerInfo(type: AnalyzerType): {
  name: string;
  description: string;
  performance: 'fast' | 'medium' | 'slow';
  accuracy: 'low' | 'medium' | 'high';
  runtime: 'tensorflow' | 'onnx';
} {
  const info = {
    mock: {
      name: 'Mock Analyzer',
      description: 'ハッシュベースの決定論的分類器（テスト用）',
      performance: 'fast' as const,
      accuracy: 'low' as const,
      runtime: 'tensorflow' as const,
    },
    mobilenet: {
      name: 'MobileNet V3',
      description: 'TensorFlow Hub事前学習済みMobileNet V3 Small',
      performance: 'fast' as const,
      accuracy: 'high' as const,
      runtime: 'tensorflow' as const,
    },
    'mobilenet-v2': {
      name: 'MobileNet V2',
      description: 'TensorFlow Hub事前学習済みMobileNet V2',
      performance: 'medium' as const,
      accuracy: 'high' as const,
      runtime: 'tensorflow' as const,
    },
    'inception-v3': {
      name: 'Inception V3',
      description: 'TensorFlow Hub事前学習済みInception V3',
      performance: 'slow' as const,
      accuracy: 'high' as const,
      runtime: 'tensorflow' as const,
    },
    'squeezenet-onnx': {
      name: 'SqueezeNet (ONNX)',
      description: 'ONNX Model Zoo事前学習済みSqueezeNet 1.1',
      performance: 'fast' as const,
      accuracy: 'medium' as const,
      runtime: 'onnx' as const,
    },
    'mobilenet-v2-onnx': {
      name: 'MobileNet V2 (ONNX)',
      description: 'ONNX Model Zoo事前学習済みMobileNet V2',
      performance: 'fast' as const,
      accuracy: 'high' as const,
      runtime: 'onnx' as const,
    },
    'resnet50-onnx': {
      name: 'ResNet-50 (ONNX)',
      description: 'ONNX Model Zoo事前学習済みResNet-50',
      performance: 'medium' as const,
      accuracy: 'high' as const,
      runtime: 'onnx' as const,
    },
  };

  return info[type];
}

/**
 * 指定したランタイムで利用可能なアナライザーの一覧を取得
 *
 * @param {string} runtime ランタイムタイプ
 * @returns {AnalyzerType[]} アナライザータイプの配列
 */
export function getAnalyzersByRuntime(runtime: 'tensorflow' | 'onnx'): AnalyzerType[] {
  const allTypes: AnalyzerType[] = [
    'mock',
    'mobilenet',
    'mobilenet-v2',
    'inception-v3',
    'squeezenet-onnx',
    'mobilenet-v2-onnx',
    'resnet50-onnx',
  ];
  return allTypes.filter((type) => getAnalyzerInfo(type).runtime === runtime);
}

/**
 * すべてのアナライザーの情報を取得
 *
 * @returns {Array} すべてのアナライザーの情報
 */
export function getAllAnalyzers() {
  const allTypes: AnalyzerType[] = [
    'mock',
    'mobilenet',
    'mobilenet-v2',
    'inception-v3',
    'squeezenet-onnx',
    'mobilenet-v2-onnx',
    'resnet50-onnx',
  ];
  return allTypes.map((type) => ({
    type,
    ...getAnalyzerInfo(type),
  }));
}
