/**
 * データベース接続モジュール
 *
 * @description SQLite データベースへの接続と基本操作を提供
 */

import { Kysely, SqliteDialect } from 'kysely';
import SQLite from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Database } from './types/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * デフォルトのデータベースファイルのパス
 */
const DEFAULT_DB_PATH = resolve(__dirname, '../../db/main.db');

/**
 * スキーマファイルのパス
 */
const SCHEMA_PATH = resolve(__dirname, '../../db/schema.sql');

/**
 * データベースファイルのパスを取得
 *
 * @returns {string} データベースファイルのパス
 */
function getDatabasePath(): string {
  return process.env.DATABASE_PATH || DEFAULT_DB_PATH;
}

/**
 * データベース接続インスタンスを作成
 *
 * @returns {Kysely<Database>} Kysely データベースインスタンス
 */
export function createDatabase(): Kysely<Database> {
  const dialect = new SqliteDialect({
    database: new SQLite(getDatabasePath()),
  });

  return new Kysely<Database>({
    dialect,
  });
}

/**
 * データベースを初期化
 *
 * @description スキーマファイルを読み込んでテーブルとビューを作成
 * @returns {void}
 */
export function initializeDatabase(): void {
  const sqlite = new SQLite(getDatabasePath());

  try {
    const schema = readFileSync(SCHEMA_PATH, 'utf-8');

    // コメント行を除去し、セミコロンで分割
    const cleanedSchema = schema
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');

    const statements = cleanedSchema
      .split(';')
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0);

    for (const statement of statements) {
      sqlite.exec(statement);
    }
  } finally {
    sqlite.close();
  }
}

/**
 * データベース接続を破棄
 *
 * @param {Kysely<Database>} db データベースインスタンス
 * @returns {Promise<void>}
 */
export async function closeDatabase(db: Kysely<Database>): Promise<void> {
  await db.destroy();
}

/**
 * グローバルなデータベースインスタンス
 */
let globalDb: Kysely<Database> | null = null;

/**
 * グローバルなデータベースインスタンスを取得
 *
 * @description シングルトンパターンでデータベース接続を管理
 * @returns {Kysely<Database>} データベースインスタンス
 */
export function getDatabase(): Kysely<Database> {
  if (!globalDb) {
    globalDb = createDatabase();
  }
  return globalDb;
}
