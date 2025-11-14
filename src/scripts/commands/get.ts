/**
 * 画像詳細表示コマンド
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { getRepository } from '../../lib/repository.js';

export const getCommand = new Command('get')
  .description('画像の詳細情報を表示します')
  .argument('<id>', '画像ID')
  .action(async (id: string) => {
    try {
      const imageId = parseInt(id);
      if (isNaN(imageId)) {
        throw new Error('IDは数値で指定してください');
      }

      const repository = await getRepository();
      const image = await repository.findById(imageId);

      if (!image) {
        console.log(chalk.yellow(`\nID ${imageId} の画像が見つかりません\n`));
        process.exit(1);
      }

      // メタデータも取得
      const metadata = await repository.findMetadataByImageAnalysisId(imageId);

      console.log(chalk.bold('\n画像詳細情報\n'));
      console.log(chalk.cyan('ID:'), image.id);
      console.log(chalk.cyan('画像パス:'), image.image_path);
      console.log(chalk.cyan('ファイル名:'), image.file_name);
      console.log(
        chalk.cyan('ファイルサイズ:'),
        image.file_size ? `${(image.file_size / 1024).toFixed(2)} KB` : 'N/A'
      );
      console.log(chalk.cyan('予測クラス:'), chalk.bold(image.predicted_class));
      console.log(chalk.cyan('信頼度:'), chalk.yellow(`${(image.confidence * 100).toFixed(2)}%`));
      console.log(chalk.cyan('分析日時:'), image.analyzed_at);
      console.log(chalk.cyan('登録日時:'), image.created_at);

      // メタデータ情報を表示
      if (metadata) {
        console.log(chalk.bold('\n分析メタデータ\n'));
        console.log(
          chalk.cyan('ランタイム:'),
          metadata.runtime === 'tensorflow' ? chalk.blue('TensorFlow') : chalk.green('ONNX')
        );
        console.log(chalk.cyan('モデル名:'), metadata.model_name);
        console.log(chalk.cyan('モデルバージョン:'), metadata.model_version || 'N/A');
        console.log(chalk.cyan('処理時間:'), `${metadata.processing_time_ms}ms`);
        if (metadata.memory_usage_mb) {
          console.log(chalk.cyan('メモリ使用量:'), `${metadata.memory_usage_mb.toFixed(2)}MB`);
        }
      }

      console.log();

      process.exit(0);
    } catch (error) {
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
