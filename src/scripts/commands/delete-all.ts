/**
 * 全画像削除コマンド
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { getRepository } from '../../lib/repository.js';
import readline from 'node:readline/promises';

export const deleteAllCommand = new Command('delete-all')
  .description('すべての画像を削除します')
  .option('-y, --yes', '確認なしで削除')
  .action(async (options) => {
    try {
      const repository = await getRepository();
      const count = await repository.count();

      if (count === 0) {
        console.log(chalk.yellow('\n削除する画像がありません\n'));
        process.exit(0);
      }

      // 確認
      if (!options.yes) {
        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout,
        });

        const answer = await rl.question(
          chalk.yellow(`\n${count}件の画像をすべて削除します。本当によろしいですか？ (y/N): `)
        );
        rl.close();

        if (answer.toLowerCase() !== 'y' && answer.toLowerCase() !== 'yes') {
          console.log(chalk.gray('\n削除をキャンセルしました\n'));
          process.exit(0);
        }
      }

      await repository.deleteAll();

      console.log(chalk.green(`\n✓ ${count}件の画像を削除しました\n`));

      process.exit(0);
    } catch (error) {
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
