/**
 * モック画像分析器
 *
 * @description ハッシュベースの決定論的分類を行う軽量な分析器
 * テストや開発環境で使用し、TensorFlow.jsの依存を避ける
 */

import { existsSync, statSync } from 'node:fs';
import {
  BaseAnalyzer,
  type AnalysisResult,
  type AnalyzerConfig,
  type RuntimeType,
} from './base-analyzer.js';

/**
 * モッククラスラベル
 */
const MOCK_CLASSES = [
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
 * モック画像分析器クラス
 */
export class MockAnalyzer extends BaseAnalyzer {
  constructor(config: AnalyzerConfig = {}) {
    super(config);
  }

  /**
   * 分析器を初期化（モックは初期化不要）
   *
   * @returns {Promise<void>}
   */
  async initialize(): Promise<void> {
    this.initialized = true;
  }

  /**
   * 画像を分析（ハッシュベースの決定論的分類）
   *
   * @param {string} imagePath 画像ファイルのパス
   * @returns {Promise<AnalysisResult>} 分析結果
   */
  async analyze(imagePath: string): Promise<AnalysisResult> {
    // パフォーマンス計測開始
    const startTime = Date.now();
    const startMemory = process.memoryUsage().heapUsed / 1024 / 1024; // MB

    // 画像の存在確認（空の場合はスキップ）
    let fileSize = 0;
    if (imagePath && existsSync(imagePath)) {
      const stats = statSync(imagePath);
      if (!stats.isFile()) {
        throw new Error(`有効な画像ファイルではありません: ${imagePath}`);
      }
      fileSize = stats.size;
    }

    // ファイル名のハッシュ値を使って決定的にクラスを選択
    const fileName = imagePath.split('/').pop() || 'unknown';
    const hash = this.hashString(fileName);

    const classIndex = Math.abs(hash) % MOCK_CLASSES.length;
    const predictedClass = MOCK_CLASSES[classIndex];

    // 信頼度もハッシュベースで生成（0.7〜0.95の範囲）
    const confidence = 0.7 + (Math.abs(hash % 100) / 100) * 0.25;

    // topK個の予測を生成
    const topPredictions = this.generateTopPredictions(hash, predictedClass, confidence);

    // パフォーマンス計測終了
    const endTime = Date.now();
    const endMemory = process.memoryUsage().heapUsed / 1024 / 1024; // MB
    const processingTimeMs = endTime - startTime;
    const memoryUsageMb = Math.max(0, endMemory - startMemory);

    return {
      predictedClass,
      confidence: Math.round(confidence * 100) / 100,
      topPredictions,
      metadata: {
        analyzer: 'mock',
        hash: hash.toString(16),
        fileSize,
      },
      performance: {
        processingTimeMs,
        memoryUsageMb,
      },
    };
  }

  /**
   * リソースをクリーンアップ（モックはクリーンアップ不要）
   *
   * @returns {Promise<void>}
   */
  async cleanup(): Promise<void> {
    this.initialized = false;
  }

  /**
   * 分析器の名前を取得
   *
   * @returns {string} 分析器の名前
   */
  getName(): string {
    return 'MockAnalyzer';
  }

  /**
   * ランタイムタイプを取得
   *
   * @returns {RuntimeType} ランタイムタイプ
   */
  getRuntime(): RuntimeType {
    return 'tensorflow'; // MockはTensorFlowとして扱う
  }

  /**
   * モデルバージョンを取得
   *
   * @returns {string} モデルバージョン
   */
  getModelVersion(): string {
    return '1.0';
  }

  /**
   * 文字列のハッシュ値を計算
   *
   * @param {string} str 文字列
   * @returns {number} ハッシュ値
   * @private
   */
  private hashString(str: string): number {
    return str.split('').reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);
  }

  /**
   * トップK個の予測を生成
   *
   * @param {number} hash ハッシュ値
   * @param {string} topClass トップクラス
   * @param {number} topConfidence トップの信頼度
   * @returns {Array} 予測結果の配列
   * @private
   */
  private generateTopPredictions(
    hash: number,
    topClass: string,
    topConfidence: number
  ): Array<{ class: string; confidence: number }> {
    const { topK = 5 } = this.config;
    const predictions = [{ class: topClass, confidence: topConfidence }];

    // 他のクラスの信頼度を生成
    const otherClasses = MOCK_CLASSES.filter((c) => c !== topClass);
    let remainingConfidence = 1.0 - topConfidence;

    for (let i = 0; i < Math.min(topK - 1, otherClasses.length); i++) {
      const classHash = hash + i;
      const classIndex = Math.abs(classHash) % otherClasses.length;
      const className = otherClasses[classIndex];

      // 残りの信頼度を分配
      const confidence = remainingConfidence * (0.3 + Math.abs(classHash % 70) / 100);
      predictions.push({
        class: className,
        confidence: Math.round(confidence * 100) / 100,
      });

      remainingConfidence -= confidence;
      otherClasses.splice(classIndex, 1);
    }

    return predictions.sort((a, b) => b.confidence - a.confidence);
  }
}
