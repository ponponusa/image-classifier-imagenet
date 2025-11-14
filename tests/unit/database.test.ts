/**
 * データベースとリポジトリのテスト
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, unlinkSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeDatabase, createDatabase } from '@/lib/database';
import { ImageAnalysisRepository } from '@/lib/repository';
import type { Kysely } from 'kysely';
import type { Database } from '@/lib/types/database';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const TEST_DB_PATH = resolve(__dirname, '../../db/test-database.db');

describe('Database and Repository', () => {
  let repository: ImageAnalysisRepository;
  let db: Kysely<Database>;

  beforeEach(async () => {
    // テスト用データベースを初期化
    if (existsSync(TEST_DB_PATH)) {
      unlinkSync(TEST_DB_PATH);
    }
    // 環境変数を設定してからinitializeDatabase
    process.env.DATABASE_PATH = TEST_DB_PATH;
    initializeDatabase();
    db = createDatabase();
    repository = new ImageAnalysisRepository(db);
  });

  afterEach(async () => {
    // DBを確実に閉じてから削除
    if (db) {
      await db.destroy();
    }
    // 少し待ってからファイル削除
    await new Promise((resolve) => setTimeout(resolve, 50));
    // テストDB削除
    if (existsSync(TEST_DB_PATH)) {
      unlinkSync(TEST_DB_PATH);
    }
    // 環境変数をクリア
    if (process.env.DATABASE_PATH === TEST_DB_PATH) {
      delete process.env.DATABASE_PATH;
    }
  });

  it('should insert and retrieve image analysis', async () => {
    const data = {
      image_path: '/path/to/image.jpg',
      file_name: 'image.jpg',
      file_size: 1024,
      predicted_class: 'cat',
      confidence: 0.95,
    };

    const id = await repository.insert(data);
    expect(id).toBeGreaterThan(0);

    const retrieved = await repository.findById(id);
    expect(retrieved).toBeDefined();
    expect(retrieved?.image_path).toBe(data.image_path);
    expect(retrieved?.predicted_class).toBe(data.predicted_class);
    expect(retrieved?.confidence).toBe(data.confidence);
  });

  it('should list images with pagination', async () => {
    // テストデータを挿入
    for (let i = 1; i <= 5; i++) {
      await repository.insert({
        image_path: `/path/to/image${i}.jpg`,
        file_name: `image${i}.jpg`,
        file_size: 1024 * i,
        predicted_class: i % 2 === 0 ? 'dog' : 'cat',
        confidence: 0.9 + i * 0.01,
      });
    }

    const images = await repository.list({ limit: 3, offset: 0 });
    expect(images).toHaveLength(3);

    const count = await repository.count();
    expect(count).toBe(5);
  });

  it('should list images by class', async () => {
    // テストデータを挿入
    await repository.insert({
      image_path: '/path/to/cat1.jpg',
      file_name: 'cat1.jpg',
      file_size: 1024,
      predicted_class: 'cat',
      confidence: 0.95,
    });

    await repository.insert({
      image_path: '/path/to/dog1.jpg',
      file_name: 'dog1.jpg',
      file_size: 2048,
      predicted_class: 'dog',
      confidence: 0.88,
    });

    await repository.insert({
      image_path: '/path/to/cat2.jpg',
      file_name: 'cat2.jpg',
      file_size: 1536,
      predicted_class: 'cat',
      confidence: 0.92,
    });

    const catImages = await repository.listByClass({ className: 'cat' });
    expect(catImages).toHaveLength(2);

    const catCount = await repository.countByClass('cat');
    expect(catCount).toBe(2);
  });

  it('should get class statistics', async () => {
    // テストデータを挿入
    await repository.insert({
      image_path: '/path/to/cat1.jpg',
      file_name: 'cat1.jpg',
      file_size: 1024,
      predicted_class: 'cat',
      confidence: 0.9,
    });

    await repository.insert({
      image_path: '/path/to/cat2.jpg',
      file_name: 'cat2.jpg',
      file_size: 1024,
      predicted_class: 'cat',
      confidence: 1.0,
    });

    const stats = await repository.listClasses();
    expect(stats).toHaveLength(1);
    expect(stats[0].class_name).toBe('cat');
    expect(stats[0].image_count).toBe(2);
    expect(stats[0].avg_confidence).toBeCloseTo(0.95, 2);
  });
});
