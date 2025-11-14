/**
 * ONNX Runtime 画像分析器の基底クラス
 *
 * @description ONNX Runtimeを使用した画像分析器の共通機能を提供
 */

import * as ort from 'onnxruntime-node';
import sharp from 'sharp';
import {
  BaseAnalyzer,
  type AnalysisResult,
  type AnalyzerConfig,
  type RuntimeType,
} from './base-analyzer.js';
import { validateImagePath, isSupportedImageFormat } from '../utils/image-preprocessor.js';
import { createWriteStream } from 'fs';
import { mkdir, access, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// モデルキャッシュディレクトリ
const MODELS_DIR = join(__dirname, '../../../.models');

// GPU警告を抑制
ort.env.logLevel = 'error';

/**
 * ImageNet クラスラベルを読み込み
 */
let IMAGENET_LABELS: string[] = [];

async function loadImageNetLabels(): Promise<string[]> {
  if (IMAGENET_LABELS.length > 0) {
    return IMAGENET_LABELS;
  }

  try {
    const labelsPath = join(__dirname, 'imagenet-labels.json');
    const data = await readFile(labelsPath, 'utf-8');
    IMAGENET_LABELS = JSON.parse(data);
    return IMAGENET_LABELS;
  } catch {
    console.warn('ImageNetラベルの読み込みに失敗しました。デフォルトラベルを使用します。');
    // フォールバック: インデックスベースのラベル
    return Array.from({ length: 1000 }, (_, i) => `class_${i}`);
  }
}

/**
 * ONNX モデル設定
 */
export interface OnnxModelConfig extends AnalyzerConfig {
  modelUrl?: string;
  modelPath?: string;
  inputSize?: number;
  mean?: number[];
  std?: number[];
}

/**
 * ONNX 画像分析器の抽象基底クラス
 */
export abstract class OnnxBaseAnalyzer extends BaseAnalyzer {
  protected session: ort.InferenceSession | null = null;
  protected modelConfig: OnnxModelConfig;
  protected abstract modelName: string;
  protected abstract modelVersion: string;

  constructor(config: OnnxModelConfig = {}) {
    super(config);
    this.modelConfig = {
      ...this.config,
      modelUrl: config.modelUrl || '',
      modelPath: config.modelPath || '',
      inputSize: config.inputSize || 224,
      mean: config.mean || [0.485, 0.456, 0.406],
      std: config.std || [0.229, 0.224, 0.225],
    };
  }

  /**
   * モデルURLを取得（サブクラスで実装）
   *
   * @returns {string} モデルのURL
   */
  protected abstract getModelUrl(): string;

  /**
   * URLからモデルファイルをダウンロード
   *
   * @param {string} url - ダウンロード元URL
   * @param {string} destPath - 保存先パス
   * @returns {Promise<void>}
   */
  private async downloadModel(url: string, destPath: string): Promise<void> {
    // ディレクトリが存在しない場合は作成
    await mkdir(dirname(destPath), { recursive: true });

    // URLからダウンロード
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`モデルのダウンロードに失敗しました: ${response.statusText}`);
    }

    if (!response.body) {
      throw new Error('レスポンスボディが空です');
    }

    // Node.js StreamとしてWebストリームを扱う
    const fileStream = createWriteStream(destPath);
    const reader = response.body.getReader();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fileStream.write(Buffer.from(value));
      }
    } finally {
      fileStream.end();
      // 書き込み完了を待機
      await new Promise<void>((resolve, reject) => {
        fileStream.on('finish', () => resolve());
        fileStream.on('error', reject);
      });
    }
  }

  /**
   * モデルパスを取得（必要に応じてダウンロード）
   *
   * @returns {Promise<string>} モデルファイルのパス
   */
  private async getOrDownloadModel(): Promise<string> {
    // modelPathが指定されている場合はそれを使用
    if (this.modelConfig.modelPath) {
      return this.modelConfig.modelPath;
    }

    // URLからファイル名を抽出
    const modelUrl = this.getModelUrl();
    const fileName = modelUrl.split('/').pop() || 'model.onnx';
    const localPath = join(MODELS_DIR, fileName);

    // ローカルに存在するか確認
    try {
      await access(localPath);
      // 存在する場合はそのまま返す
      return localPath;
    } catch {
      // 存在しない場合はダウンロード
      console.log(`モデルをダウンロード中: ${fileName}...`);
      await this.downloadModel(modelUrl, localPath);
      console.log(`ダウンロード完了: ${localPath}`);
      return localPath;
    }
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
      const modelPath = await this.getOrDownloadModel();

      // ONNX Runtimeセッションを作成
      this.session = await ort.InferenceSession.create(modelPath, {
        executionProviders: ['cpu'], // CPUプロバイダーを使用
        graphOptimizationLevel: 'all',
      });

      this.initialized = true;
    } catch (error) {
      throw new Error(
        `ONNX モデルの初期化に失敗しました: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * 画像を前処理
   *
   * @param {string} imagePath 画像ファイルのパス
   * @returns {Promise<Float32Array>} 前処理済み画像データ
   */
  protected async preprocessImage(imagePath: string): Promise<Float32Array> {
    const inputSize = this.modelConfig.inputSize || 224;
    const mean = this.modelConfig.mean || [0.485, 0.456, 0.406];
    const std = this.modelConfig.std || [0.229, 0.224, 0.225];

    // 画像を読み込み、リサイズ
    const imageBuffer = await sharp(imagePath)
      .resize(inputSize, inputSize)
      .removeAlpha()
      .raw()
      .toBuffer();

    // RGB値を正規化
    const imageData = new Float32Array(3 * inputSize * inputSize);
    const channels = 3;

    for (let i = 0; i < inputSize * inputSize; i++) {
      for (let c = 0; c < channels; c++) {
        const pixelValue = imageBuffer[i * channels + c] / 255.0;
        // ImageNet標準化: (pixel / 255 - mean) / std
        imageData[c * inputSize * inputSize + i] = (pixelValue - mean[c]) / std[c];
      }
    }

    return imageData;
  }

  /**
   * 画像を分析
   *
   * @param {string} imagePath 画像ファイルのパス
   * @returns {Promise<AnalysisResult>} 分析結果
   */
  async analyze(imagePath: string): Promise<AnalysisResult> {
    if (!this.initialized || !this.session) {
      throw new Error('ONNX モデルが初期化されていません');
    }

    // 画像検証
    if (!validateImagePath(imagePath)) {
      throw new Error(`画像ファイルが見つかりません: ${imagePath}`);
    }

    if (!isSupportedImageFormat(imagePath)) {
      throw new Error(`サポートされていない画像形式です: ${imagePath}`);
    }

    // パフォーマンス計測開始
    const startTime = Date.now();
    const startMemory = process.memoryUsage().heapUsed / 1024 / 1024; // MB

    try {
      // 画像を前処理
      const imageData = await this.preprocessImage(imagePath);
      const inputSize = this.modelConfig.inputSize || 224;

      // テンソルを作成
      const inputTensor = new ort.Tensor('float32', imageData, [1, 3, inputSize, inputSize]);

      // 推論実行
      const feeds = { [this.session.inputNames[0]]: inputTensor };
      const results = await this.session.run(feeds);

      // 出力テンソルを取得
      const outputTensor = results[this.session.outputNames[0]];
      const predictions = outputTensor.data as Float32Array;

      // Top-K予測を取得
      const { topK = 5 } = this.config;
      const topIndices: number[] = [];
      const topProbs: number[] = [];

      // ソフトマックスを適用（簡易版）
      const expScores = Array.from(predictions).map((x) => Math.exp(x));
      const sumExp = expScores.reduce((a, b) => a + b, 0);
      const probabilities = expScores.map((x) => x / sumExp);

      // 上位K個を取得
      for (let i = 0; i < topK; i++) {
        let maxIdx = 0;
        let maxProb = -1;
        for (let j = 0; j < probabilities.length; j++) {
          if (!topIndices.includes(j) && probabilities[j] > maxProb) {
            maxProb = probabilities[j];
            maxIdx = j;
          }
        }
        topIndices.push(maxIdx);
        topProbs.push(maxProb);
      }

      // クラス名を取得
      const labels = await loadImageNetLabels();
      const topPredictions = topIndices.map((idx, i) => ({
        class: labels[idx] || `class_${idx}`,
        confidence: Math.round(topProbs[i] * 100) / 100,
      }));

      // パフォーマンス計測終了
      const endTime = Date.now();
      const endMemory = process.memoryUsage().heapUsed / 1024 / 1024; // MB
      const processingTimeMs = endTime - startTime;
      const memoryUsageMb = Math.max(0, endMemory - startMemory);

      return {
        predictedClass: topPredictions[0].class,
        confidence: topPredictions[0].confidence,
        topPredictions,
        metadata: {
          analyzer: this.modelName,
          runtime: 'onnx',
          version: this.modelVersion,
        },
        performance: {
          processingTimeMs,
          memoryUsageMb,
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
    if (this.session) {
      await this.session.release();
      this.session = null;
    }
    this.initialized = false;
  }

  /**
   * ランタイムタイプを取得
   *
   * @returns {RuntimeType} ランタイムタイプ
   */
  getRuntime(): RuntimeType {
    return 'onnx';
  }

  /**
   * モデルバージョンを取得
   *
   * @returns {string} モデルバージョン
   */
  getModelVersion(): string {
    return this.modelVersion;
  }
}
