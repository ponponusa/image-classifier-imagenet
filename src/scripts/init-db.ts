#!/usr/bin/env node

/**
 * データベース初期化スクリプト
 *
 * @description データベースを初期化してテーブルとビューを作成
 */

import { initializeDatabase } from '../lib/database.js';
import pino from 'pino';

const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  },
});

/**
 * メイン処理
 */
async function main(): Promise<void> {
  try {
    logger.info('データベースを初期化しています...');
    initializeDatabase();
    logger.info('データベースの初期化が完了しました');
    process.exit(0);
  } catch (error) {
    logger.error(error, 'データベースの初期化に失敗しました');
    process.exit(1);
  }
}

main();
