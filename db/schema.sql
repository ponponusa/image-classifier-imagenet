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
