/**
 * アナライザー一覧表示コマンド
 */

import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import {
  getAvailableAnalyzers,
  getAnalyzerInfo,
  getAnalyzersByRuntime,
} from '../../lib/analyzers/factory.js';

export const analyzersCommand = new Command('analyzers')
  .description('利用可能なアナライザーの一覧を表示します')
  .option('-r, --runtime <type>', 'ランタイムでフィルタ (tensorflow, onnx)')
  .action(async (options) => {
    try {
      // アナライザーリストを取得
      const analyzers = options.runtime
        ? getAnalyzersByRuntime(options.runtime)
        : getAvailableAnalyzers();

      if (analyzers.length === 0) {
        console.log(chalk.yellow('\n利用可能なアナライザーがありません\n'));
        process.exit(0);
      }

      // テーブルを作成
      const table = new Table({
        head: [
          chalk.cyan('タイプ'),
          chalk.cyan('名前'),
          chalk.cyan('ランタイム'),
          chalk.cyan('パフォーマンス'),
          chalk.cyan('精度'),
          chalk.cyan('説明'),
        ],
        colWidths: [20, 25, 12, 15, 10, 50],
        wordWrap: true,
      });

      // アナライザー情報をテーブルに追加
      for (const type of analyzers) {
        const info = getAnalyzerInfo(type);
        table.push([
          type,
          info.name,
          info.runtime === 'tensorflow' ? chalk.blue('TensorFlow') : chalk.green('ONNX'),
          info.performance === 'fast'
            ? chalk.green('高速')
            : info.performance === 'medium'
              ? chalk.yellow('中速')
              : chalk.red('低速'),
          info.accuracy === 'high'
            ? chalk.green('高')
            : info.accuracy === 'medium'
              ? chalk.yellow('中')
              : chalk.gray('低'),
          info.description,
        ]);
      }

      console.log(
        chalk.bold(
          `\n利用可能なアナライザー${options.runtime ? ` (${options.runtime})` : ''}: ${analyzers.length}個\n`
        )
      );
      console.log(table.toString());

      console.log(chalk.gray('\n使用例:'));
      console.log(chalk.gray('  image-classifier-cli register -i image.jpg -a mobilenet'));
      console.log(chalk.gray('  image-classifier-cli register -i image.jpg -a squeezenet-onnx\n'));

      process.exit(0);
    } catch (error) {
      console.error(
        chalk.red(`\n✗ エラー: ${error instanceof Error ? error.message : String(error)}\n`)
      );
      process.exit(1);
    }
  });
