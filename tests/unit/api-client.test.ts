/**
 * APIクライアントのユニットテスト
 */

import { describe, it, expect, beforeEach, vi, afterEach, type Mock } from 'vitest';
import axios, { type AxiosInstance } from 'axios';
import { ApiClient, ApiClientError, resetApiClient } from '../../src/lib/api-client.js';
import { getImageAnalyzer, type ImageAnalyzer } from '../../src/lib/image-analyzer.js';

vi.mock('axios');
vi.mock('../../src/lib/image-analyzer.js');

describe('ApiClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetApiClient();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('モックモード', () => {
    it('画像分析が成功する', async () => {
      const mockAnalyzer: Partial<ImageAnalyzer> = {
        initialize: vi.fn().mockResolvedValue(undefined),
        analyze: vi.fn().mockResolvedValue({
          predictedClass: 'cat',
          confidence: 0.95,
          analyzedAt: '2024-01-01T00:00:00.000Z',
        }),
        dispose: vi.fn(),
      };

      vi.mocked(getImageAnalyzer).mockReturnValue(mockAnalyzer as ImageAnalyzer);

      const client = new ApiClient({ useMock: true });
      const response = await client.analyzeImage({
        imagePath: '/path/to/image.jpg',
      });

      expect(response.success).toBe(true);
      expect(response.data).toEqual({
        predictedClass: 'cat',
        confidence: 0.95,
        analyzedAt: '2024-01-01T00:00:00.000Z',
      });
      expect(mockAnalyzer.initialize).toHaveBeenCalledOnce();
      expect(mockAnalyzer.analyze).toHaveBeenCalledWith('/path/to/image.jpg');
    });

    it('画像分析が失敗した場合エラーレスポンスを返す', async () => {
      const mockAnalyzer: Partial<ImageAnalyzer> = {
        initialize: vi.fn().mockResolvedValue(undefined),
        analyze: vi.fn().mockRejectedValue(new Error('分析エラー')),
        dispose: vi.fn(),
      };

      vi.mocked(getImageAnalyzer).mockReturnValue(mockAnalyzer as ImageAnalyzer);

      const client = new ApiClient({ useMock: true });
      const response = await client.analyzeImage({
        imagePath: '/path/to/invalid.jpg',
      });

      expect(response.success).toBe(false);
      expect(response.error).toBe('分析エラー');
    });

    it('ヘルスチェックが常に成功する', async () => {
      const client = new ApiClient({ useMock: true });
      const healthy = await client.healthCheck();
      expect(healthy).toBe(true);
    });
  });

  describe('実APIモード', () => {
    it('画像分析が成功する', async () => {
      const mockPost: Mock = vi.fn().mockResolvedValue({
        data: {
          success: true,
          data: {
            predictedClass: 'dog',
            confidence: 0.88,
            analyzedAt: '2024-01-01T00:00:00.000Z',
          },
        },
      });

      const mockAxiosInstance: Partial<AxiosInstance> = {
        post: mockPost,
        get: vi.fn(),
      };

      vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as AxiosInstance);

      const client = new ApiClient({ useMock: false });
      const response = await client.analyzeImage({
        imagePath: '/path/to/image.jpg',
      });

      expect(response.success).toBe(true);
      expect(response.data).toEqual({
        predictedClass: 'dog',
        confidence: 0.88,
        analyzedAt: '2024-01-01T00:00:00.000Z',
      });
      expect(mockPost).toHaveBeenCalledWith('/analyze', {
        imagePath: '/path/to/image.jpg',
      });
    });

    it('APIエラー時にApiClientErrorをスローする', async () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            error: 'Internal Server Error',
          },
        },
        message: 'Request failed',
      };

      const mockPost: Mock = vi.fn().mockRejectedValue(axiosError);
      const mockAxiosInstance: Partial<AxiosInstance> = {
        post: mockPost,
        get: vi.fn(),
      };

      vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as AxiosInstance);
      vi.mocked(axios.isAxiosError).mockReturnValue(true);

      const client = new ApiClient({ useMock: false });

      await expect(client.analyzeImage({ imagePath: '/path/to/image.jpg' })).rejects.toThrow(
        ApiClientError
      );

      await expect(client.analyzeImage({ imagePath: '/path/to/image.jpg' })).rejects.toThrow(
        'Internal Server Error'
      );
    });

    it('ヘルスチェックが成功する', async () => {
      const mockGet: Mock = vi.fn().mockResolvedValue({ status: 200 });
      const mockAxiosInstance: Partial<AxiosInstance> = {
        post: vi.fn(),
        get: mockGet,
      };

      vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as AxiosInstance);

      const client = new ApiClient({ useMock: false });
      const healthy = await client.healthCheck();

      expect(healthy).toBe(true);
      expect(mockGet).toHaveBeenCalledWith('/health');
    });

    it('ヘルスチェックが失敗する', async () => {
      const mockGet: Mock = vi.fn().mockRejectedValue(new Error('Connection failed'));
      const mockAxiosInstance: Partial<AxiosInstance> = {
        post: vi.fn(),
        get: mockGet,
      };

      vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as AxiosInstance);

      const client = new ApiClient({ useMock: false });
      const healthy = await client.healthCheck();

      expect(healthy).toBe(false);
    });
  });

  describe('設定', () => {
    it('カスタム設定でクライアントを作成できる', () => {
      const config = {
        baseURL: 'https://custom.api.com',
        timeout: 5000,
        useMock: false,
      };

      const client = new ApiClient(config);
      expect(client).toBeInstanceOf(ApiClient);
    });

    it('デフォルト設定でクライアントを作成できる', () => {
      const client = new ApiClient();
      expect(client).toBeInstanceOf(ApiClient);
    });
  });
});

describe('ApiClientError', () => {
  it('エラーメッセージとステータスコードを持つ', () => {
    const error = new ApiClientError('Test error', 404);
    expect(error.message).toBe('Test error');
    expect(error.statusCode).toBe(404);
    expect(error.name).toBe('ApiClientError');
  });

  it('ステータスコードなしで作成できる', () => {
    const error = new ApiClientError('Test error');
    expect(error.message).toBe('Test error');
    expect(error.statusCode).toBeUndefined();
  });
});
