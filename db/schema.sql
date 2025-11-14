-- データベーススキーマ定義
-- 画像分析結果を保存するテーブル

CREATE TABLE IF NOT EXISTS image_analysis (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image_path TEXT NOT NULL,
  predicted_class TEXT NOT NULL,
  confidence REAL NOT NULL,
  analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_image_path ON image_analysis(image_path);
CREATE INDEX IF NOT EXISTS idx_analyzed_at ON image_analysis(analyzed_at);
