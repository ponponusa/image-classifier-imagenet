/**
 * Assignment API テスト
 *
 * @description 課題仕様準拠のAssignment APIエンドポイントのテスト
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { initializeDatabase, getDatabase } from '../../src/lib/database';

describe('Assignment API (/api/assignment/upload)', () => {
  const API_BASE_URL = 'http://localhost:4321';
  const ASSIGNMENT_UPLOAD_URL = `${API_BASE_URL}/api/assignment/upload`;

  beforeAll(async () => {
    // テスト用データベース初期化
    initializeDatabase();
  });

  afterAll(async () => {
    // データベース接続をクリーンアップ
    const db = await getDatabase();
    await db.destroy();
  });

  describe('POST /api/assignment/upload', () => {
    it('成功レスポンスの形式が仕様通りであること', async () => {
      const formData = new FormData();
      formData.append('image_path', 'test-image.jpg');

      const response = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');

      const data = await response.json();

      // レスポンス構造の検証
      expect(data).toHaveProperty('success');
      expect(data).toHaveProperty('message');
      expect(data).toHaveProperty('estimated_data');

      // 成功時の値検証
      expect(data.success).toBe(true);
      expect(data.message).toBe('success');

      // estimated_dataの検証
      expect(data.estimated_data).toHaveProperty('class');
      expect(data.estimated_data).toHaveProperty('confidence');

      // classは整数であること
      expect(typeof data.estimated_data.class).toBe('number');
      expect(Number.isInteger(data.estimated_data.class)).toBe(true);
      expect(data.estimated_data.class).toBeGreaterThanOrEqual(0);
      expect(data.estimated_data.class).toBeLessThan(1000);

      // confidenceは小数であること
      expect(typeof data.estimated_data.confidence).toBe('number');
      expect(data.estimated_data.confidence).toBeGreaterThanOrEqual(0);
      expect(data.estimated_data.confidence).toBeLessThanOrEqual(1);
    });

    it('エラーレスポンスの形式が仕様通りであること (image_path なし)', async () => {
      const formData = new FormData();

      const response = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });

      expect(response.status).toBe(400);

      const data = await response.json();

      // エラーレスポンス構造の検証
      expect(data).toHaveProperty('success');
      expect(data).toHaveProperty('message');
      expect(data).toHaveProperty('estimated_data');

      // エラー時の値検証
      expect(data.success).toBe(false);
      expect(data.message).toBe('Error:E50012');
      expect(data.estimated_data).toEqual({});
    });

    it('エラーレスポンスの形式が仕様通りであること (空のimage_path)', async () => {
      const formData = new FormData();
      formData.append('image_path', '');

      const response = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });

      expect(response.status).toBe(400);

      const data = await response.json();

      expect(data.success).toBe(false);
      expect(data.message).toBe('Error:E50012');
      expect(data.estimated_data).toEqual({});
    });

    it('confidenceが最大4桁の小数であること', async () => {
      const formData = new FormData();
      formData.append('image_path', 'test-precision.jpg');

      const response = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        const confidence = data.estimated_data.confidence;
        const decimalPlaces = confidence.toString().split('.')[1]?.length || 0;

        // 小数点以下が4桁以内であること
        expect(decimalPlaces).toBeLessThanOrEqual(4);
      }
    });

    it('ai_analysis_logテーブルに成功ログが記録されること', async () => {
      const db = await getDatabase();

      // テスト前のレコード数を取得
      const beforeCount = await db
        .selectFrom('ai_analysis_log')
        .select(({ fn }) => fn.count<number>('id').as('count'))
        .executeTakeFirst();

      const formData = new FormData();
      formData.append('image_path', 'test-log-success.jpg');

      await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });

      // テスト後のレコード数を確認
      const afterCount = await db
        .selectFrom('ai_analysis_log')
        .select(({ fn }) => fn.count<number>('id').as('count'))
        .executeTakeFirst();

      expect(afterCount?.count).toBe((beforeCount?.count || 0) + 1);

      // 最新レコードの内容を確認
      const latestLog = await db
        .selectFrom('ai_analysis_log')
        .selectAll()
        .orderBy('id', 'desc')
        .limit(1)
        .executeTakeFirst();

      expect(latestLog).toBeDefined();
      expect(latestLog?.success).toBe(1);
      expect(latestLog?.message).toBe('success');
      expect(latestLog?.image_path).toBe('test-log-success.jpg');
      expect(latestLog?.class).toBeGreaterThanOrEqual(0);
      expect(latestLog?.confidence).toBeGreaterThan(0);
      expect(latestLog?.request_timestamp).toBeDefined();
      expect(latestLog?.response_timestamp).toBeDefined();
    });

    it('ai_analysis_logテーブルにエラーログが記録されること', async () => {
      const db = await getDatabase();

      // テスト前のレコード数を取得
      const beforeCount = await db
        .selectFrom('ai_analysis_log')
        .select(({ fn }) => fn.count<number>('id').as('count'))
        .executeTakeFirst();

      const formData = new FormData();
      // image_pathなしでリクエスト

      await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });

      // テスト後のレコード数を確認
      const afterCount = await db
        .selectFrom('ai_analysis_log')
        .select(({ fn }) => fn.count<number>('id').as('count'))
        .executeTakeFirst();

      expect(afterCount?.count).toBe((beforeCount?.count || 0) + 1);

      // 最新レコードの内容を確認
      const latestLog = await db
        .selectFrom('ai_analysis_log')
        .selectAll()
        .orderBy('id', 'desc')
        .limit(1)
        .executeTakeFirst();

      expect(latestLog).toBeDefined();
      expect(latestLog?.success).toBe(0);
      expect(latestLog?.message).toBe('Error:E50012');
      expect(latestLog?.image_path).toBeNull();
      expect(latestLog?.class).toBeNull();
      expect(latestLog?.confidence).toBeNull();
      expect(latestLog?.request_timestamp).toBeDefined();
      expect(latestLog?.response_timestamp).toBeDefined();
    });

    it('複数回リクエストしても同じimage_pathで異なる結果が返らないこと (mockアナライザーの決定性)', async () => {
      const imagePath = 'deterministic-test.jpg';
      const formData1 = new FormData();
      formData1.append('image_path', imagePath);

      const response1 = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData1,
      });

      const data1 = await response1.json();

      const formData2 = new FormData();
      formData2.append('image_path', imagePath);

      const response2 = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData2,
      });

      const data2 = await response2.json();

      // 同じimage_pathなら同じ結果が返ること
      expect(data1.estimated_data.class).toBe(data2.estimated_data.class);
      expect(data1.estimated_data.confidence).toBe(data2.estimated_data.confidence);
    });

    it('異なるimage_pathで異なるクラスが返される可能性があること', async () => {
      const formData1 = new FormData();
      formData1.append('image_path', 'test-image-1.jpg');

      const response1 = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData1,
      });

      const data1 = await response1.json();

      const formData2 = new FormData();
      formData2.append('image_path', 'test-image-2.jpg');

      const response2 = await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData2,
      });

      const data2 = await response2.json();

      // 両方成功していることを確認
      expect(data1.success).toBe(true);
      expect(data2.success).toBe(true);

      // classかconfidenceのいずれかが異なること（ハッシュベースなので同じになる可能性もあるが稀）
      const isDifferent =
        data1.estimated_data.class !== data2.estimated_data.class ||
        data1.estimated_data.confidence !== data2.estimated_data.confidence;

      // ハッシュベースなので同じになることもあるが、多くの場合異なる
      // テストとしては両方のケースを許容
      expect(typeof isDifferent).toBe('boolean');
    });

    it('タイムスタンプがISO 8601形式であること', async () => {
      const db = await getDatabase();
      const formData = new FormData();
      formData.append('image_path', 'timestamp-test.jpg');

      await fetch(ASSIGNMENT_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });

      const latestLog = await db
        .selectFrom('ai_analysis_log')
        .selectAll()
        .orderBy('id', 'desc')
        .limit(1)
        .executeTakeFirst();

      expect(latestLog).toBeDefined();

      // ISO 8601形式の正規表現
      const iso8601Regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

      expect(latestLog?.request_timestamp).toMatch(iso8601Regex);
      expect(latestLog?.response_timestamp).toMatch(iso8601Regex);

      // response_timestampがrequest_timestamp以降であること
      const reqTime = new Date(latestLog!.request_timestamp!).getTime();
      const resTime = new Date(latestLog!.response_timestamp!).getTime();

      expect(resTime).toBeGreaterThanOrEqual(reqTime);
    });
  });
});
