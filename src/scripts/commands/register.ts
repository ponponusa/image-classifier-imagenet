/**
 * 画像登録・分析コマンド
 */

import { Command } from 'commander';
import chalk from 'chalk';
import pino from 'pino';
import { getApiClient } from '../../lib/api-client.js';
import { getRepository } from '../../lib/repository.js';
import { validateImagePath } from '../../lib/utils/image-preprocessor.js';
import fs from 'node:fs';

const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
    },
  },
});

export const registerCommand = new Command('register')
  .description('画像を登録して分析します')
  .requiredOption('-i, --image <path>', '画像ファイルのパス')
  .option('-a, --analyzer <type>', '使用する分析器 (mock, mobilenet)', 'mock')
  .action(async (options) => {
    try {
      const imagePath = options.image;

      // 画像パスの検証
      logger.info(`画像を検証中: ${imagePath}`);
      await validateImagePath(imagePath);

      // ファイル情報取得
      const stats = fs.statSync(imagePath);
      const fileName = imagePath.split('/').pop() || 'unknown';
      const analyzerType = options.analyzer;

      // API経由で画像分析
      logger.info(`画像を分析中... (analyzer: ${analyzerType})`);

      // 環境変数を一時的に設定
      const originalAnalyzerType = process.env.ANALYZER_TYPE;
      process.env.ANALYZER_TYPE = analyzerType;

      let response;
      try {
        const apiClient = getApiClient({ useMock: true });
        response = await apiClient.analyzeImage({ imagePath });

        if (!response.success || !response.data) {
          throw new Error(response.error || '分析に失敗しました');
        }
      } finally {
        // 環境変数を元に戻す
        if (originalAnalyzerType) {
          process.env.ANALYZER_TYPE = originalAnalyzerType;
        } else {
          delete process.env.ANALYZER_TYPE;
        }
      }

      // データベースに保存
      logger.info('分析結果をデータベースに保存中...');
      const repository = await getRepository();
      const id = await repository.insert({
        image_path: imagePath,
        file_name: fileName,
        file_size: stats.size,
        predicted_class: response.data.predictedClass,
        confidence: response.data.confidence,
        analyzed_at: response.data.analyzedAt,
      });

      // 登録した画像情報を取得
      const result = await repository.findById(id);
      if (!result) {
        throw new Error('登録した画像が見つかりませんでした');
      }

      console.log(chalk.green('\n✓ 画像の分析が完了しました\n'));
      console.log(chalk.bold('登録ID:'), result.id);
      console.log(chalk.bold('ファイル名:'), result.file_name);
      console.log(chalk.bold('予測クラス:'), chalk.cyan(result.predicted_class));
      console.log(chalk.bold('信頼度:'), chalk.yellow(`${(result.confidence * 100).toFixed(2)}%`));
      console.log(chalk.bold('分析日時:'), result.analyzed_at);

      process.exit(0);
    } catch (error) {
      logger.error(error);
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
