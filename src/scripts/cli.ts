#!/usr/bin/env node
/**
 * CLIエントリーポイント
 */

import { Command } from 'commander';
import { registerCommand } from './commands/register.js';
import { listCommand } from './commands/list.js';
import { getCommand } from './commands/get.js';
import { classesCommand } from './commands/classes.js';
import { imagesByClassCommand } from './commands/images-by-class.js';
import { deleteCommand } from './commands/delete.js';
import { deleteAllCommand } from './commands/delete-all.js';
import { analyzersCommand } from './commands/analyzers.js';

const program = new Command();

program.name('image-classifier-cli').description('AI画像分析CLIツール').version('1.0.0');

// 各コマンドを登録
program.addCommand(registerCommand);
program.addCommand(listCommand);
program.addCommand(getCommand);
program.addCommand(classesCommand);
program.addCommand(imagesByClassCommand);
program.addCommand(deleteCommand);
program.addCommand(deleteAllCommand);
program.addCommand(analyzersCommand);

program.parse();
