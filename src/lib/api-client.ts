/**
 * APIクライアント
 *
 * @description 画像分析APIとの通信を行うクライアント
 */

import axios, { type AxiosInstance } from 'axios';

/**
 * API リクエスト
 */
export interface AnalyzeImageRequest {
  imagePath: string;
}

/**
 * API レスポンス
 */
export interface AnalyzeImageResponse {
  success: boolean;
  data?: {
    predictedClass: string;
    confidence: number;
    analyzedAt: string;
  };
  error?: string;
}

/**
 * APIクライアント設定
 */
export interface ApiClientConfig {
  baseURL?: string;
  timeout?: number;
  useMock?: boolean;
}

/**
 * APIクライアントエラー
 */
export class ApiClientError extends Error {
  constructor(
    message: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

/**
 * APIクライアントクラス
 */
export class ApiClient {
  private client: AxiosInstance;
  private useMock: boolean;

  /**
   * コンストラクタ
   *
   * @param {ApiClientConfig} config クライアント設定
   */
  constructor(config: ApiClientConfig = {}) {
    const {
      baseURL = 'https://api.example.com/v1',
      timeout = 30000,
      useMock = process.env.NODE_ENV === 'test' ? true : true, // テスト時は必ずモック
    } = config;

    this.useMock = useMock;

    this.client = axios.create({
      baseURL,
      timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * 画像を分析
   *
   * @param {AnalyzeImageRequest} request リクエスト
   * @returns {Promise<AnalyzeImageResponse>} レスポンス
   * @throws {ApiClientError} API通信エラー
   */
  async analyzeImage(request: AnalyzeImageRequest): Promise<AnalyzeImageResponse> {
    // モックモードの場合はローカルで分析
    if (this.useMock) {
      return this.mockAnalyzeImage(request);
    }

    try {
      const response = await this.client.post<AnalyzeImageResponse>('/analyze', request);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiClientError(
          error.response?.data?.error || error.message || 'API通信エラーが発生しました',
          error.response?.status
        );
      }
      throw new ApiClientError(
        `予期しないエラーが発生しました: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * モック分析（ローカルで画像分析を実行）
   *
   * @param {AnalyzeImageRequest} request リクエスト
   * @returns {Promise<AnalyzeImageResponse>} レスポンス
   * @private
   */
  private async mockAnalyzeImage(request: AnalyzeImageRequest): Promise<AnalyzeImageResponse> {
    try {
      // 新しいanalyzerアーキテクチャを使用
      const { getCachedAnalyzer } = await import('./analyzers/factory.js');
      const analyzer = getCachedAnalyzer();

      // 初期化
      if (!analyzer.isInitialized()) {
        await analyzer.initialize();
      }

      // 分析実行
      const result = await analyzer.analyze(request.imagePath);

      return {
        success: true,
        data: {
          predictedClass: result.predictedClass,
          confidence: result.confidence,
          analyzedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '画像分析中にエラーが発生しました',
      };
    }
  }

  /**
   * ヘルスチェック
   *
   * @returns {Promise<boolean>} APIが正常に動作している場合 true
   */
  async healthCheck(): Promise<boolean> {
    if (this.useMock) {
      return true;
    }

    try {
      await this.client.get('/health');
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * グローバルなAPIクライアントインスタンス
 */
let globalClient: ApiClient | null = null;

/**
 * グローバルなAPIクライアントインスタンスを取得
 *
 * @description シングルトンパターンでAPIクライアントを管理
 * @param {ApiClientConfig} config クライアント設定
 * @returns {ApiClient} APIクライアントインスタンス
 */
export function getApiClient(config?: ApiClientConfig): ApiClient {
  if (!globalClient) {
    globalClient = new ApiClient(config);
  }
  return globalClient;
}

/**
 * グローバルなAPIクライアントインスタンスをリセット
 *
 * @returns {void}
 */
export function resetApiClient(): void {
  globalClient = null;
}

/**
 * 画像を分析するヘルパー関数
 *
 * @param {string} imagePath 画像パス
 * @param {string} [analyzerType] 使用する分析器タイプ (mock, mobilenet)
 * @returns {Promise<{predicted_class: string; confidence: number}>} 分析結果
 */
export async function analyzeImage(
  imagePath: string,
  analyzerType?: string
): Promise<{ predicted_class: string; confidence: number }> {
  // analyzerTypeが指定された場合は環境変数を一時的に設定
  const originalAnalyzerType = process.env.ANALYZER_TYPE;
  if (analyzerType) {
    process.env.ANALYZER_TYPE = analyzerType;
  }

  try {
    const client = getApiClient();
    const response = await client.analyzeImage({ imagePath });

    if (!response.success || !response.data) {
      throw new Error(response.error || '画像分析に失敗しました');
    }

    return {
      predicted_class: response.data.predictedClass,
      confidence: response.data.confidence,
    };
  } finally {
    // 環境変数を元に戻す
    if (analyzerType) {
      if (originalAnalyzerType) {
        process.env.ANALYZER_TYPE = originalAnalyzerType;
      } else {
        delete process.env.ANALYZER_TYPE;
      }
    }
  }
}
