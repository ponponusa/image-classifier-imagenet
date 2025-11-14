/**
 * 画像削除コマンド
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { getRepository } from '../../lib/repository.js';

export const deleteCommand = new Command('delete')
  .description('指定したIDの画像を削除します')
  .argument('<id>', '画像ID')
  .action(async (id: string) => {
    try {
      const imageId = parseInt(id);
      if (isNaN(imageId)) {
        throw new Error('IDは数値で指定してください');
      }

      const repository = await getRepository();

      // 削除前に存在確認
      const image = await repository.findById(imageId);
      if (!image) {
        console.log(chalk.yellow(`\nID ${imageId} の画像が見つかりません\n`));
        process.exit(1);
      }

      await repository.delete(imageId);

      console.log(chalk.green(`\n✓ ID ${imageId} の画像「${image.file_name}」を削除しました\n`));

      process.exit(0);
    } catch (error) {
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
