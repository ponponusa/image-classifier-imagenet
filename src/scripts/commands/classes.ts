/**
 * クラス統計表示コマンド
 */

import { Command } from 'commander';
import Table from 'cli-table3';
import chalk from 'chalk';
import { getRepository } from '../../lib/repository.js';

export const classesCommand = new Command('classes')
  .description('クラス別の統計情報を表示します')
  .option(
    '-s, --sort <field>',
    'ソートフィールド (class_name|image_count|avg_confidence)',
    'image_count'
  )
  .option('--order <order>', 'ソート順序 (asc|desc)', 'desc')
  .action(async (options) => {
    try {
      const sortBy = options.sort as 'class_name' | 'image_count' | 'avg_confidence';
      const order = options.order as 'asc' | 'desc';

      const repository = await getRepository();
      const classes = await repository.listClasses({ sortBy, order });

      if (classes.length === 0) {
        console.log(chalk.yellow('\nクラス統計情報がありません（画像を登録してください）\n'));
        process.exit(0);
      }

      const table = new Table({
        head: [
          chalk.cyan('クラス名'),
          chalk.cyan('画像数'),
          chalk.cyan('平均信頼度'),
          chalk.cyan('最小信頼度'),
          chalk.cyan('最大信頼度'),
        ],
        colWidths: [15, 10, 15, 15, 15],
      });

      for (const classInfo of classes) {
        table.push([
          classInfo.class_name,
          classInfo.image_count.toString(),
          classInfo.avg_confidence ? `${(classInfo.avg_confidence * 100).toFixed(2)}%` : 'N/A',
          classInfo.min_confidence ? `${(classInfo.min_confidence * 100).toFixed(2)}%` : 'N/A',
          classInfo.max_confidence ? `${(classInfo.max_confidence * 100).toFixed(2)}%` : 'N/A',
        ]);
      }

      console.log('\n' + table.toString());
      console.log(chalk.gray(`\n全${classes.length}クラス\n`));

      process.exit(0);
    } catch (error) {
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
