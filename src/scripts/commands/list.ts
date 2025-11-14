/**
 * 画像リスト表示コマンド
 */

import { Command } from 'commander';
import Table from 'cli-table3';
import chalk from 'chalk';
import { getRepository } from '../../lib/repository.js';

export const listCommand = new Command('list')
  .description('登録された画像の一覧を表示します')
  .option('-l, --limit <number>', '表示件数', '10')
  .option('-o, --offset <number>', 'スキップ件数', '0')
  .option('-s, --sort <field>', 'ソートフィールド (id|analyzed_at|confidence)', 'id')
  .option('--order <order>', 'ソート順序 (asc|desc)', 'desc')
  .action(async (options) => {
    try {
      const limit = parseInt(options.limit);
      const offset = parseInt(options.offset);
      const sortBy = options.sort as 'id' | 'analyzed_at' | 'confidence';
      const order = options.order as 'asc' | 'desc';

      const repository = await getRepository();
      const images = await repository.list({ limit, offset, sortBy, order });
      const total = await repository.count();

      if (images.length === 0) {
        console.log(chalk.yellow('\n登録された画像がありません\n'));
        process.exit(0);
      }

      const table = new Table({
        head: [
          chalk.cyan('ID'),
          chalk.cyan('ファイル名'),
          chalk.cyan('クラス'),
          chalk.cyan('信頼度'),
          chalk.cyan('分析日時'),
        ],
        colWidths: [8, 30, 15, 12, 22],
      });

      for (const image of images) {
        table.push([
          image.id.toString(),
          image.file_name.length > 25 ? image.file_name.substring(0, 25) + '...' : image.file_name,
          image.predicted_class,
          `${(image.confidence * 100).toFixed(2)}%`,
          String(image.analyzed_at),
        ]);
      }

      console.log('\n' + table.toString());
      console.log(chalk.gray(`\n表示: ${offset + 1}-${offset + images.length} / 全${total}件\n`));

      process.exit(0);
    } catch (error) {
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
