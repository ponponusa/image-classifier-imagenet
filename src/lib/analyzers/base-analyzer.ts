/**
 * 画像分析器の基底インターフェース
 *
 * @description 様々な画像分析手法を統一的に扱うための抽象化層
 */

/**
 * ランタイムタイプ
 */
export type RuntimeType = 'tensorflow' | 'onnx';

/**
 * パフォーマンスメトリクス
 */
export interface PerformanceMetrics {
  processingTimeMs: number;
  memoryUsageMb?: number;
}

/**
 * 画像分析結果
 */
export interface AnalysisResult {
  predictedClass: string;
  confidence: number;
  topPredictions?: Array<{
    class: string;
    confidence: number;
  }>;
  metadata?: Record<string, unknown>;
  performance?: PerformanceMetrics;
}

/**
 * 分析器設定
 */
export interface AnalyzerConfig {
  modelPath?: string;
  topK?: number;
  threshold?: number;
  useCache?: boolean;
}

/**
 * 画像分析器の抽象基底クラス
 */
export abstract class BaseAnalyzer {
  protected config: AnalyzerConfig;
  protected initialized = false;

  constructor(config: AnalyzerConfig = {}) {
    this.config = {
      topK: 5,
      threshold: 0.1,
      useCache: false,
      ...config,
    };
  }

  /**
   * 分析器を初期化
   *
   * @returns {Promise<void>}
   */
  abstract initialize(): Promise<void>;

  /**
   * 画像を分析
   *
   * @param {string} imagePath 画像ファイルのパス
   * @returns {Promise<AnalysisResult>} 分析結果
   */
  abstract analyze(imagePath: string): Promise<AnalysisResult>;

  /**
   * リソースをクリーンアップ
   *
   * @returns {Promise<void>}
   */
  abstract cleanup(): Promise<void>;

  /**
   * 分析器が初期化済みか確認
   *
   * @returns {boolean} 初期化済みの場合true
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * 分析器の名前を取得
   *
   * @returns {string} 分析器の名前
   */
  abstract getName(): string;

  /**
   * ランタイムタイプを取得
   *
   * @returns {RuntimeType} ランタイムタイプ
   */
  abstract getRuntime(): RuntimeType;

  /**
   * モデルバージョンを取得
   *
   * @returns {string | undefined} モデルバージョン
   */
  getModelVersion(): string | undefined {
    return undefined;
  }
}
