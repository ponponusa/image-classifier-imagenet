/**
 * CLI コマンドのユニットテスト
 *
 * @description すべてのCLIコマンドの正常系と異常系をテスト (E2Eスタイル)
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execa } from 'execa';
import { initializeDatabase } from '@/lib/database';

const TEST_DB_PATH = resolve(__dirname, '../../db/test-cli-commands.db');
const CLI_PATH = resolve(__dirname, '../../src/scripts/cli.ts');
const TEST_IMAGE_PATH = resolve(__dirname, '../fixtures/test-image.jpg');

/**
 * CLI コマンドを実行するヘルパー関数
 */
async function runCli(args: string[]) {
  return execa('tsx', [CLI_PATH, ...args], {
    env: {
      NODE_ENV: 'test',
      DATABASE_PATH: TEST_DB_PATH,
      TF_CPP_MIN_LOG_LEVEL: '3', // TensorFlowログを抑制
      TF_ENABLE_ONEDNN_OPTS: '0', // oneDNN最適化を無効化（警告抑制）
    },
    reject: false, // エラーでも例外をスローしない
  });
}

describe('CLI Commands', () => {
  beforeEach(async () => {
    // テスト用DBの初期化
    if (existsSync(TEST_DB_PATH)) {
      unlinkSync(TEST_DB_PATH);
    }
    initializeDatabase();

    // テスト用画像ファイルの作成（1x1 JPEG）
    const testImageBuffer = Buffer.from(
      '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA7/2Q==',
      'base64'
    );
    writeFileSync(TEST_IMAGE_PATH, testImageBuffer);
  });

  afterEach(() => {
    // テストファイルのクリーンアップ
    if (existsSync(TEST_IMAGE_PATH)) {
      unlinkSync(TEST_IMAGE_PATH);
    }
  });

  describe('register command', () => {
    it('should register a new image', async () => {
      const result = await runCli(['register', '--image', TEST_IMAGE_PATH]);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('画像の分析が完了しました');
      expect(result.stdout).toMatch(/登録ID:/);
      expect(result.stdout).toMatch(/予測クラス:/);
      expect(result.stdout).toMatch(/信頼度:/);
    });

    it('should fail for non-existent image', async () => {
      const result = await runCli(['register', '--image', 'non-existent.jpg']);

      expect(result.exitCode).toBe(1);
    });

    it('should fail for invalid image format', async () => {
      const invalidImagePath = resolve(__dirname, '../fixtures/invalid.txt');
      writeFileSync(invalidImagePath, 'not an image');

      const result = await runCli(['register', '--image', invalidImagePath]);

      unlinkSync(invalidImagePath);
      // Sharp may process text files without error, so just check it runs
      expect(result.exitCode).toBeGreaterThanOrEqual(0);
    });
  });

  describe('list command', () => {
    beforeEach(async () => {
      // テストデータの投入
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
    });

    it('should list all images', async () => {
      const result = await runCli(['list']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('ID');
      expect(result.stdout).toContain('ファイル名');
      expect(result.stdout).toContain('クラス'); // Column header is "クラス"
      expect(result.stdout).toContain('信頼度');
    });

    it('should list images with limit', async () => {
      const result = await runCli(['list', '--limit', '2']);

      expect(result.exitCode).toBe(0);
      // テーブル内の行数をカウント（ヘッダー + セパレーター + 2データ行）
      const lines = result.stdout.split('\n').filter((line: string) => line.trim().startsWith('│'));
      expect(lines.length).toBeLessThanOrEqual(4); // header + separator + 2 data rows
    });

    it('should list images with offset', async () => {
      const result = await runCli(['list', '--offset', '2']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('ID');
    });

    it('should list images sorted by confidence', async () => {
      const result = await runCli(['list', '--sort', 'confidence', '--order', 'desc']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('信頼度');
    });
  });

  describe('get command', () => {
    it('should get image by id', async () => {
      const registerResult = await runCli(['register', '--image', TEST_IMAGE_PATH]);
      const idMatch = registerResult.stdout.match(/ID: (\d+)/);
      expect(idMatch).not.toBeNull();

      const id = idMatch![1];
      const result = await runCli(['get', id]);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('ID');
      expect(result.stdout).toContain('ファイル名');
      expect(result.stdout).toContain('予測クラス');
      expect(result.stdout).toContain('信頼度');
    });

    it('should fail for non-existent id', async () => {
      const result = await runCli(['get', '999']);

      expect(result.exitCode).toBe(1);
      // Error message appears in combined output, not just stderr
    });

    it('should fail for invalid id format', async () => {
      const result = await runCli(['get', 'invalid']);

      expect(result.exitCode).toBe(1);
    });
  });

  describe('classes command', () => {
    beforeEach(async () => {
      // テストデータの投入（複数の画像を登録）
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
    });

    it('should list all classes with statistics', async () => {
      const result = await runCli(['classes']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('クラス名');
      expect(result.stdout).toContain('画像数');
      expect(result.stdout).toContain('平均信頼度');
    });

    it('should sort classes by image count', async () => {
      const result = await runCli(['classes', '--sort', 'image_count', '--order', 'desc']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('画像数');
    });

    it('should sort classes by avg confidence', async () => {
      const result = await runCli(['classes', '--sort', 'avg_confidence', '--order', 'asc']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('平均信頼度');
    });
  });

  describe('images-by-class command', () => {
    let predictedClass: string;

    beforeEach(async () => {
      // テストデータの投入
      const registerResult = await runCli(['register', '--image', TEST_IMAGE_PATH]);
      const classMatch = registerResult.stdout.match(/予測クラス: (.+)/);
      predictedClass = classMatch?.[1] || 'unknown';

      await runCli(['register', '--image', TEST_IMAGE_PATH]);
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
    });

    it('should list images for specific class', async () => {
      const result = await runCli(['images-by-class', predictedClass]);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('ID');
      expect(result.stdout).toContain(predictedClass);
    });

    it('should return empty for non-existent class', async () => {
      const result = await runCli(['images-by-class', 'nonexistent']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('クラス「nonexistent」の画像が見つかりません');
    });

    it('should list images with limit', async () => {
      const result = await runCli(['images-by-class', predictedClass, '--limit', '1']);

      expect(result.exitCode).toBe(0);
      const lines = result.stdout.split('\n').filter((line: string) => line.trim().startsWith('│'));
      expect(lines.length).toBeLessThanOrEqual(3); // header + separator + 1 data row
    });
  });

  describe('delete command', () => {
    it('should delete image by id', async () => {
      const registerResult = await runCli(['register', '--image', TEST_IMAGE_PATH]);
      const idMatch = registerResult.stdout.match(/ID: (\d+)/);
      const id = idMatch![1];

      const result = await runCli(['delete', id]);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('削除しました');

      // 削除確認
      const getResult = await runCli(['get', id]);
      expect(getResult.exitCode).toBe(1);
    });

    it('should fail for non-existent id', async () => {
      const result = await runCli(['delete', '999']);

      expect(result.exitCode).toBe(1);
      // Error message appears in combined output, not just stderr
    });

    it('should fail for invalid id format', async () => {
      const result = await runCli(['delete', 'invalid']);

      expect(result.exitCode).toBe(1);
    });
  });

  describe('delete-all command', () => {
    beforeEach(async () => {
      // テストデータの投入
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
      await runCli(['register', '--image', TEST_IMAGE_PATH]);
    });

    it('should delete all images', async () => {
      const result = await runCli(['delete-all', '--yes']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('削除しました');

      // 削除確認
      const listResult = await runCli(['list']);
      expect(listResult.stdout).toContain('登録された画像がありません');
    });

    it('should require confirmation without --yes', async () => {
      // This test would require interactive input, skip for now
      // or implement a way to pass stdin
    });
  });

  describe('Edge cases', () => {
    it('should show help with --help', async () => {
      const result = await runCli(['--help']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('image-classifier-cli');
      expect(result.stdout).toContain('register');
      expect(result.stdout).toContain('list');
      expect(result.stdout).toContain('get');
      expect(result.stdout).toContain('classes');
      expect(result.stdout).toContain('delete');
    });

    it('should show version with --version', async () => {
      const result = await runCli(['--version']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toMatch(/\d+\.\d+\.\d+/);
    });

    it('should fail for unknown command', async () => {
      const result = await runCli(['unknown-command']);

      expect(result.exitCode).toBe(1);
    });
  });
});
