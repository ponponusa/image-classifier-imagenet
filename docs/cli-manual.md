# CLI マニュアル

## 概要

このCLIツールは、画像ファイルを分析し、その結果をデータベースに保存するためのコマンドラインツールです。

## インストール

```bash
pnpm install
```

## 使用方法

```bash
node src/scripts/index.js analyze --image <画像ファイルのパス>
```

### オプション

- `--image, -i <path>`: 分析する画像ファイルのパス（必須）
- `--help, -h`: ヘルプを表示
- `--version, -v`: バージョンを表示

## 例

```bash
# 画像を分析
node src/scripts/index.js analyze --image ./public/sample.jpg

# ヘルプを表示
node src/scripts/index.js --help
```

## 詳細

詳細な使用方法については、README.md を参照してください。
