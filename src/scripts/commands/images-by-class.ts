/**
 * クラス別画像リスト表示コマンド
 */

import { Command } from 'commander';
import Table from 'cli-table3';
import chalk from 'chalk';
import { getRepository } from '../../lib/repository.js';

export const imagesByClassCommand = new Command('images-by-class')
  .description('指定したクラスの画像一覧を表示します')
  .argument('<className>', 'クラス名')
  .option('-l, --limit <number>', '表示件数', '10')
  .option('-o, --offset <number>', 'スキップ件数', '0')
  .option('-s, --sort <field>', 'ソートフィールド (id|image_path|confidence)', 'id')
  .option('--order <order>', 'ソート順序 (asc|desc)', 'desc')
  .action(async (className: string, options) => {
    try {
      const limit = parseInt(options.limit);
      const offset = parseInt(options.offset);
      const sortBy = options.sort as 'id' | 'image_path' | 'confidence';
      const order = options.order as 'asc' | 'desc';

      const repository = await getRepository();
      const images = await repository.listByClass({
        className,
        limit,
        offset,
        sortBy,
        order,
      });
      const total = await repository.countByClass(className);

      if (images.length === 0) {
        console.log(chalk.yellow(`\nクラス「${className}」の画像が見つかりません\n`));
        process.exit(0);
      }

      const table = new Table({
        head: [
          chalk.cyan('ID'),
          chalk.cyan('ファイル名'),
          chalk.cyan('信頼度'),
          chalk.cyan('分析日時'),
        ],
        colWidths: [8, 40, 12, 22],
      });

      for (const image of images) {
        table.push([
          image.id.toString(),
          image.file_name.length > 35 ? image.file_name.substring(0, 35) + '...' : image.file_name,
          `${(image.confidence * 100).toFixed(2)}%`,
          String(image.analyzed_at),
        ]);
      }

      console.log(chalk.bold(`\nクラス「${className}」の画像一覧\n`) + table.toString());
      console.log(chalk.gray(`\n表示: ${offset + 1}-${offset + images.length} / 全${total}件\n`));

      process.exit(0);
    } catch (error) {
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
