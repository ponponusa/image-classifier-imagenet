/**
 * 画像分析モジュール
 *
 * @description 新しいanalyzerアーキテクチャを使用した画像分類
 */

import { getCachedAnalyzer, type AnalyzerType } from './analyzers/factory.js';
import type { AnalysisResult as BaseAnalysisResult } from './analyzers/base-analyzer.js';
import { getImageInfo } from './utils/image-preprocessor.js';

/**
 * 画像分析結果
 *
 * @description 従来の互換性のための拡張型
 */
export interface AnalysisResult extends BaseAnalysisResult {
  imagePath: string;
  fileName: string;
  fileSize: number;
  analyzedAt: string;
}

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
 * 画像分析クラス（新しいanalyzerアーキテクチャのラッパー）
 *
 * @deprecated 新しいコードではgetCachedAnalyzer()を直接使用してください
 */
export class ImageAnalyzer {
  private analyzerType: AnalyzerType;

  /**
   * コンストラクタ
   *
   * @param {AnalyzerType} [analyzerType] 使用する分析器タイプ
   */
  constructor(analyzerType?: AnalyzerType) {
    this.analyzerType = analyzerType ?? 'mock';
  }

  /**
   * モデルを初期化
   *
   * @returns {Promise<void>}
   */
  async initialize(): Promise<void> {
    const analyzer = getCachedAnalyzer(this.analyzerType);
    await analyzer.initialize();
  }

  /**
   * 画像を分析
   *
   * @param {string} imagePath 画像ファイルのパス
   * @returns {Promise<AnalysisResult>} 分析結果
   * @throws {ImageAnalysisError} 画像の読み込みまたは分析に失敗した場合
   */
  async analyze(imagePath: string): Promise<AnalysisResult> {
    try {
      const analyzer = getCachedAnalyzer(this.analyzerType);

      // 初期化
      if (!analyzer.isInitialized()) {
        await analyzer.initialize();
      }

      // 画像情報を取得
      const imageInfo = await getImageInfo(imagePath);

      // 分析実行
      const result = await analyzer.analyze(imagePath);

      return {
        ...result,
        imagePath: imageInfo.path,
        fileName: imageInfo.fileName,
        fileSize: imageInfo.fileSize,
        analyzedAt: new Date().toISOString(),
      };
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
   * @returns {Promise<void>}
   */
  async dispose(): Promise<void> {
    const analyzer = getCachedAnalyzer(this.analyzerType);
    if (typeof analyzer.cleanup === 'function') {
      await analyzer.cleanup();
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

/**
 * 直接的な画像分析ヘルパー関数
 *
 * @param {string} imagePath 画像ファイルのパス
 * @param {AnalyzerType} [analyzerType] 使用する分析器タイプ
 * @returns {Promise<AnalysisResult>} 分析結果
 */
export async function analyzeImage(
  imagePath: string,
  analyzerType?: AnalyzerType
): Promise<AnalysisResult> {
  const analyzer = new ImageAnalyzer(analyzerType);
  return analyzer.analyze(imagePath);
}
