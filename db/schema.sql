-- データベーススキーマ定義
-- 画像分析結果を保存するテーブル

-- 画像分析結果テーブル
CREATE TABLE IF NOT EXISTS image_analysis (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  predicted_class TEXT NOT NULL,
  confidence REAL NOT NULL CHECK(confidence >= 0 AND confidence <= 1),
  analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_image_path ON image_analysis(image_path);
CREATE INDEX IF NOT EXISTS idx_predicted_class ON image_analysis(predicted_class);
CREATE INDEX IF NOT EXISTS idx_analyzed_at ON image_analysis(analyzed_at);
CREATE INDEX IF NOT EXISTS idx_confidence ON image_analysis(confidence);

-- 分析メタデータテーブル（ランタイム、モデル、パフォーマンス情報）
CREATE TABLE IF NOT EXISTS analysis_metadata (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image_analysis_id INTEGER NOT NULL,
  runtime TEXT NOT NULL CHECK(runtime IN ('tensorflow', 'onnx', 'onnx-web')),
  model_name TEXT NOT NULL,
  model_version TEXT,
  processing_time_ms INTEGER NOT NULL,
  memory_usage_mb REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (image_analysis_id) REFERENCES image_analysis(id) ON DELETE CASCADE
);

-- メタデータインデックス
CREATE INDEX IF NOT EXISTS idx_metadata_analysis_id ON analysis_metadata(image_analysis_id);
CREATE INDEX IF NOT EXISTS idx_metadata_runtime ON analysis_metadata(runtime);
CREATE INDEX IF NOT EXISTS idx_metadata_model_name ON analysis_metadata(model_name);

-- AI分析ログテーブル（課題仕様）
CREATE TABLE IF NOT EXISTS ai_analysis_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image_path TEXT,
  success INTEGER NOT NULL CHECK(success IN (0, 1)),
  message TEXT,
  class INTEGER,
  confidence REAL CHECK(confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  request_timestamp TEXT,
  response_timestamp TEXT
);

-- AI分析ログインデックス
CREATE INDEX IF NOT EXISTS idx_ai_log_image_path ON ai_analysis_log(image_path);
CREATE INDEX IF NOT EXISTS idx_ai_log_success ON ai_analysis_log(success);
CREATE INDEX IF NOT EXISTS idx_ai_log_request_timestamp ON ai_analysis_log(request_timestamp);

-- クラス統計ビュー（集計用）
CREATE VIEW IF NOT EXISTS class_statistics AS
SELECT 
  predicted_class AS class_name,
  COUNT(*) AS image_count,
  AVG(confidence) AS avg_confidence,
  MIN(confidence) AS min_confidence,
  MAX(confidence) AS max_confidence
FROM image_analysis
GROUP BY predicted_class;
