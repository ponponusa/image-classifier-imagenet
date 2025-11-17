/**
 * マイグレーション: runtime列に'onnx-web'を追加
 *
 * SQLiteはCHECK制約の直接変更ができないため、
 * 新しいテーブルを作成してデータを移行する
 */

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');

// 環境変数からデータベースパスを取得（デフォルトは db/main.db）
const DEFAULT_DB_PATH = resolve(projectRoot, 'db/main.db');
const dbPath = process.env.DATABASE_PATH || DEFAULT_DB_PATH;
const db = new Database(dbPath);

console.log(`[${new Date().toISOString()}] データベースパス: ${dbPath}`);

console.log(`[${new Date().toISOString()}] マイグレーション開始: runtime列に'onnx-web'を追加`);

try {
  // トランザクション開始
  db.exec('BEGIN TRANSACTION');

  // テーブルの存在確認
  const tableExists = db
    .prepare(
      `
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='analysis_metadata'
  `
    )
    .get();

  if (!tableExists) {
    console.log(
      `[${new Date().toISOString()}] analysis_metadataテーブルが存在しません。スキップします。`
    );
    db.exec('COMMIT');
    process.exit(0);
  }

  // 1. 既存データのバックアップ（一時テーブル）
  db.exec(`
    CREATE TABLE IF NOT EXISTS analysis_metadata_backup AS 
    SELECT * FROM analysis_metadata;
  `);

  console.log(`[${new Date().toISOString()}] 既存データをバックアップしました`);

  // 2. 既存テーブルを削除
  db.exec('DROP TABLE IF EXISTS analysis_metadata;');

  // 3. 新しいスキーマでテーブルを作成
  db.exec(`
    CREATE TABLE analysis_metadata (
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
  `);

  console.log(`[${new Date().toISOString()}] 新しいスキーマでテーブルを作成しました`);

  // 4. データを復元
  db.exec(`
    INSERT INTO analysis_metadata 
    SELECT * FROM analysis_metadata_backup;
  `);

  console.log(`[${new Date().toISOString()}] データを復元しました`);

  // 5. インデックスを再作成
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_metadata_analysis_id ON analysis_metadata(image_analysis_id);
    CREATE INDEX IF NOT EXISTS idx_metadata_runtime ON analysis_metadata(runtime);
    CREATE INDEX IF NOT EXISTS idx_metadata_model_name ON analysis_metadata(model_name);
  `);

  console.log(`[${new Date().toISOString()}] インデックスを再作成しました`);

  // 6. バックアップテーブルを削除
  db.exec('DROP TABLE analysis_metadata_backup;');

  // トランザクションコミット
  db.exec('COMMIT');

  console.log(`[${new Date().toISOString()}] マイグレーション完了`);

  // 結果確認
  const count = db.prepare('SELECT COUNT(*) as count FROM analysis_metadata').get() as {
    count: number;
  };
  console.log(`[${new Date().toISOString()}] 移行されたレコード数: ${count.count}`);
} catch (error) {
  // エラー時はロールバック
  db.exec('ROLLBACK');
  console.error(`[${new Date().toISOString()}] マイグレーションエラー:`, error);
  process.exit(1);
} finally {
  db.close();
}
