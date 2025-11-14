/**
 * 画像登録・分析コマンド
 */

import { Command } from 'commander';
import chalk from 'chalk';
import pino from 'pino';
import { getRepository } from '../../lib/repository.js';
import { getAnalyzer, type AnalyzerType } from '../../lib/analyzers/factory.js';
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
  .option(
    '-a, --analyzer <type>',
    '使用する分析器 (mock, mobilenet, mobilenet-v2, inception-v3, squeezenet-onnx, mobilenet-v2-onnx, resnet50-onnx)',
    'mock'
  )
  .action(async (options) => {
    try {
      const imagePath = options.image;
      const analyzerType = options.analyzer as AnalyzerType;

      // 画像パスの検証
      logger.info(`画像を検証中: ${imagePath}`);
      await validateImagePath(imagePath);

      // ファイル情報取得
      const stats = fs.statSync(imagePath);
      const fileName = imagePath.split('/').pop() || 'unknown';

      // アナライザーを取得して初期化
      logger.info(`画像を分析中... (analyzer: ${analyzerType})`);
      const analyzer = getAnalyzer(analyzerType);
      await analyzer.initialize();

      try {
        // 画像を分析
        const result = await analyzer.analyze(imagePath);

        // データベースに保存
        logger.info('分析結果をデータベースに保存中...');
        const repository = await getRepository();
        const id = await repository.insert({
          image_path: imagePath,
          file_name: fileName,
          file_size: stats.size,
          predicted_class: result.predictedClass,
          confidence: result.confidence,
          analyzed_at: new Date().toISOString(),
        });

        // メタデータを保存
        if (result.performance) {
          await repository.insertMetadata({
            image_analysis_id: id,
            runtime: analyzer.getRuntime(),
            model_name: analyzer.getName(),
            model_version: analyzer.getModelVersion() || 'unknown',
            processing_time_ms: result.performance.processingTimeMs,
            memory_usage_mb: result.performance.memoryUsageMb ?? null,
          });
        }

        // 登録した画像情報を取得
        const saved = await repository.findById(id);
        if (!saved) {
          throw new Error('登録した画像が見つかりませんでした');
        }

        console.log(chalk.green('\n✓ 画像の分析が完了しました\n'));
        console.log(chalk.bold('登録ID:'), saved.id);
        console.log(chalk.bold('ファイル名:'), saved.file_name);
        console.log(chalk.bold('予測クラス:'), chalk.cyan(saved.predicted_class));
        console.log(chalk.bold('信頼度:'), chalk.yellow(`${(saved.confidence * 100).toFixed(2)}%`));
        console.log(chalk.bold('分析日時:'), saved.analyzed_at);

        if (result.performance) {
          console.log(chalk.bold('\nパフォーマンス情報:'));
          console.log(chalk.bold('  処理時間:'), `${result.performance.processingTimeMs}ms`);
          if (result.performance.memoryUsageMb) {
            console.log(
              chalk.bold('  メモリ使用量:'),
              `${result.performance.memoryUsageMb.toFixed(2)}MB`
            );
          }
        }

        process.exit(0);
      } finally {
        // リソースをクリーンアップ
        await analyzer.cleanup();
      }
    } catch (error) {
      logger.error(error);
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
