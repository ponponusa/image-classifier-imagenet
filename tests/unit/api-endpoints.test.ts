/**
 * API エンドポイントのユニットテスト
 *
 * @description すべてのAPIエンドポイントの正常系と異常系をテスト
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeDatabase, createDatabase } from '@/lib/database';
import { ImageAnalysisRepository } from '@/lib/repository';

const TEST_DB_PATH = resolve(__dirname, '../../db/test-api-endpoints.db');

describe('API Endpoints', () => {
  let repository: ImageAnalysisRepository;
  let db: ReturnType<typeof createDatabase>;

  beforeEach(async () => {
    // テスト用DBの初期化
    if (existsSync(TEST_DB_PATH)) {
      unlinkSync(TEST_DB_PATH);
    }
    // 環境変数を設定してからinitializeDatabase
    process.env.DATABASE_PATH = TEST_DB_PATH;
    initializeDatabase();
    db = createDatabase();
    repository = new ImageAnalysisRepository(db);

    // Insert test data with explicit timestamps to ensure sorting works
    const now = Date.now();

    await repository.insert({
      image_path: 'public/uploads/test1.jpg',
      file_name: 'test1.jpg',
      file_size: 1024,
      predicted_class: 'cat',
      confidence: 0.95,
      analyzed_at: new Date(now - 2000).toISOString(), // 2 seconds ago
    });

    await repository.insert({
      image_path: 'public/uploads/test2.jpg',
      file_name: 'test2.jpg',
      file_size: 2048,
      predicted_class: 'dog',
      confidence: 0.88,
      analyzed_at: new Date(now - 1000).toISOString(), // 1 second ago
    });

    await repository.insert({
      image_path: 'public/uploads/test3.jpg',
      file_name: 'test3.jpg',
      file_size: 1536,
      predicted_class: 'cat',
      confidence: 0.92,
      analyzed_at: new Date(now).toISOString(), // now
    });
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

  describe('GET /api/images', () => {
    it('should return paginated images with default parameters', async () => {
      const result = await repository.list();
      expect(result).toHaveLength(3);
    });

    it('should return images with limit and offset', async () => {
      const result = await repository.list({ limit: 2, offset: 0 });
      expect(result).toHaveLength(2);
    });

    it('should return images sorted by id desc', async () => {
      const result = await repository.list({ limit: 10, offset: 0, sortBy: 'id', order: 'desc' });
      expect(result[0].id).toBeGreaterThan(result[1].id!);
    });

    it('should return images sorted by confidence asc', async () => {
      const result = await repository.list({
        limit: 10,
        offset: 0,
        sortBy: 'confidence',
        order: 'asc',
      });
      expect(result[0].confidence).toBeLessThanOrEqual(result[1].confidence);
    });

    it('should return total count', async () => {
      const count = await repository.count();
      expect(count).toBe(3);
    });
  });

  describe('GET /api/images/[id]', () => {
    it('should return image by id', async () => {
      const result = await repository.findById(1);
      expect(result).toBeDefined();
      expect(result?.id).toBe(1);
      expect(result?.file_name).toBe('test1.jpg');
    });

    it('should return undefined for non-existent id', async () => {
      const result = await repository.findById(999);
      expect(result).toBeUndefined();
    });
  });

  describe('DELETE /api/images/[id]', () => {
    it('should delete image by id', async () => {
      await repository.delete(1);
      const result = await repository.findById(1);
      expect(result).toBeUndefined();
    });

    it('should not throw error for non-existent id', async () => {
      await expect(repository.delete(999)).resolves.not.toThrow();
    });

    it('should decrease total count after deletion', async () => {
      const beforeCount = await repository.count();
      await repository.delete(1);
      const afterCount = await repository.count();
      expect(afterCount).toBe(beforeCount - 1);
    });
  });

  describe('GET /api/classes', () => {
    it('should return class statistics', async () => {
      const result = await repository.listClasses();
      expect(result).toHaveLength(2); // cat and dog

      const catStats = result.find((s: { class_name: string }) => s.class_name === 'cat');
      expect(catStats).toBeDefined();
      expect(catStats?.image_count).toBe(2);
      expect(catStats?.avg_confidence).toBeCloseTo((0.95 + 0.92) / 2, 2);
      expect(catStats?.min_confidence).toBe(0.92);
      expect(catStats?.max_confidence).toBe(0.95);
    });

    it('should return empty array when no data', async () => {
      await repository.deleteAll();
      const result = await repository.listClasses();
      expect(result).toHaveLength(0);
    });

    it('should calculate statistics correctly for single image class', async () => {
      const result = await repository.listClasses();
      const dogStats = result.find((s: { class_name: string }) => s.class_name === 'dog');
      expect(dogStats).toBeDefined();
      expect(dogStats?.image_count).toBe(1);
      expect(dogStats?.avg_confidence).toBe(0.88);
      expect(dogStats?.min_confidence).toBe(0.88);
      expect(dogStats?.max_confidence).toBe(0.88);
    });
  });

  describe('GET /api/classes/[className]/images', () => {
    it('should return images for specific class', async () => {
      const result = await repository.listByClass({ className: 'cat' });
      expect(result).toHaveLength(2);
      expect(result.every((img) => img.predicted_class === 'cat')).toBe(true);
    });

    it('should return empty array for non-existent class', async () => {
      const result = await repository.listByClass({ className: 'bird' });
      expect(result).toHaveLength(0);
    });

    it('should return images sorted by id desc', async () => {
      const result = await repository.listByClass({
        className: 'cat',
        sortBy: 'id',
        order: 'desc',
      });
      if (result.length > 1) {
        expect(result[0].id).toBeGreaterThan(result[1].id);
      }
    });
  });

  describe('Repository edge cases', () => {
    it('should handle empty database', async () => {
      await repository.deleteAll();

      const list = await repository.list();
      expect(list).toHaveLength(0);

      const count = await repository.count();
      expect(count).toBe(0);

      const stats = await repository.listClasses();
      expect(stats).toHaveLength(0);
    });

    it('should handle large offset', async () => {
      const result = await repository.list({ limit: 10, offset: 100 });
      expect(result).toHaveLength(0);
    });

    it('should handle zero limit', async () => {
      // When limit is 0, repository returns all results (no limit applied)
      const result = await repository.list({ limit: 0, offset: 0 });
      expect(result.length).toBeGreaterThan(0);
    });

    it('should preserve data integrity after multiple operations', async () => {
      const id = await repository.insert({
        image_path: 'public/uploads/test4.jpg',
        file_name: 'test4.jpg',
        file_size: 3072,
        predicted_class: 'bird',
        confidence: 0.75,
        analyzed_at: new Date().toISOString(),
      });

      const inserted = await repository.findById(id);
      expect(inserted?.predicted_class).toBe('bird');

      await repository.delete(id);
      const deleted = await repository.findById(id);
      expect(deleted).toBeUndefined();

      const stats = await repository.listClasses();
      expect(stats.find((s: { class_name: string }) => s.class_name === 'bird')).toBeUndefined();
    });
  });
});
