/**
 * データベース型定義
 *
 * @description Kysely で使用するデータベーススキーマの型定義
 */

import type { ColumnType } from 'kysely';

/**
 * 画像分析結果テーブルの型定義
 */
export interface ImageAnalysisTable {
  id: ColumnType<number, never, never>;
  image_path: string;
  file_name: string;
  file_size: number | null;
  predicted_class: string;
  confidence: number;
  analyzed_at: ColumnType<string, string | undefined, never>;
  created_at: ColumnType<string, string | undefined, never>;
}

/**
 * 分析メタデータテーブルの型定義
 */
export interface AnalysisMetadataTable {
  id: ColumnType<number, never, never>;
  image_analysis_id: number;
  runtime: 'tensorflow' | 'onnx' | 'onnx-web';
  model_name: string;
  model_version: string | null;
  processing_time_ms: number;
  memory_usage_mb: number | null;
  created_at: ColumnType<string, string | undefined, never>;
}

/**
 * クラス統計ビューの型定義
 */
export interface ClassStatisticsView {
  class_name: string;
  image_count: number;
  avg_confidence: number;
  min_confidence: number;
  max_confidence: number;
}

/**
 * AI分析ログテーブルの型定義（課題仕様）
 */
export interface AiAnalysisLogTable {
  id: ColumnType<number, never, never>;
  image_path: string | null;
  success: number;
  message: string | null;
  class: number | null;
  confidence: number | null;
  request_timestamp: string | null;
  response_timestamp: string | null;
}

/**
 * データベース全体の型定義
 */
export interface Database {
  image_analysis: ImageAnalysisTable;
  analysis_metadata: AnalysisMetadataTable;
  class_statistics: ClassStatisticsView;
  ai_analysis_log: AiAnalysisLogTable;
}

/**
 * 新規画像分析レコード挿入用の型
 */
export type NewImageAnalysis = Omit<ImageAnalysisTable, 'id' | 'analyzed_at' | 'created_at'> & {
  analyzed_at?: string;
  created_at?: string;
};

/**
 * 新規分析メタデータレコード挿入用の型
 */
export type NewAnalysisMetadata = Omit<AnalysisMetadataTable, 'id' | 'created_at'> & {
  created_at?: string;
};

/**
 * 画像分析レコード更新用の型
 */
export type ImageAnalysisUpdate = Partial<Omit<ImageAnalysisTable, 'id' | 'created_at'>>;
