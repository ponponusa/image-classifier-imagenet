# CLI マニュアル

## 概要

このCLIツールは、画像ファイルをAIで分析し、その結果をデータベースに保存するためのコマンドラインツールです。
7種類のアナライザー（TensorFlow.js 4種 + ONNX Runtime 3種）から選択して画像分類を実行できます。

## インストール

```bash
pnpm install
```

## データベースの初期化

初回実行時はデータベースを初期化してください：

```bash
pnpm run init-db
```

## 使用方法

### 基本的な使用方法

```bash
pnpm run cli <コマンド> [オプション]
```

## コマンド一覧

### 1. register - 画像を登録して分析

画像ファイルを登録し、AIで分析してデータベースに保存します。

```bash
pnpm run cli register -i <画像ファイルのパス> [-a <アナライザー名>]
```

**オプション:**

- `-i, --image <path>`: 分析する画像ファイルのパス（必須）
- `-a, --analyzer <name>`: 使用するアナライザー（省略時: mobilenet）

**利用可能なアナライザー:**

| アナライザー名      | ランタイム    | 処理速度 | 精度 | 用途                 |
| ------------------- | ------------- | -------- | ---- | -------------------- |
| `mock`              | -             | 最速     | -    | 開発・テスト用       |
| `mobilenet`         | TensorFlow.js | 速い     | 高   | バランス型（推奨）   |
| `mobilenet-v2`      | TensorFlow.js | 速い     | 高   | 軽量版               |
| `inception-v3`      | TensorFlow.js | 遅い     | 最高 | 高精度が必要な場合   |
| `squeezenet`        | ONNX Runtime  | 最速     | 中   | リソース制約環境     |
| `mobilenet-v2-onnx` | ONNX Runtime  | 速い     | 高   | ONNX版バランス型     |
| `resnet50`          | ONNX Runtime  | 遅い     | 最高 | 最高精度が必要な場合 |

**例:**

```bash
# MobileNetで分析（デフォルト）
pnpm run cli register -i ./public/images/cat.jpg

# SqueezeNet（ONNX Runtime - 高速）で分析
pnpm run cli register -i ./public/images/dog.jpg -a squeezenet

# ResNet-50（ONNX Runtime - 高精度）で分析
pnpm run cli register -i ./public/images/bird.jpg -a resnet50

# Inception V3（TensorFlow.js - 高精度）で分析
pnpm run cli register -i ./public/images/car.jpg -a inception-v3

# Mock（開発用）で分析
pnpm run cli register -i ./public/images/test.jpg -a mock
```

### 2. list - 登録済み画像の一覧表示

データベースに登録されている画像の一覧を表示します。

```bash
pnpm run cli list [--limit <件数>]
```

**オプション:**

- `-l, --limit <number>`: 表示件数（省略時: 10件）

**例:**

```bash
# 最新10件を表示
pnpm run cli list

# 最新50件を表示
pnpm run cli list --limit 50
```

### 3. get - 画像の詳細情報を取得

指定したIDの画像の詳細情報（分析結果、メタデータなど）を表示します。

```bash
pnpm run cli get <画像ID>
```

**例:**

```bash
# ID 1 の画像詳細を表示
pnpm run cli get 1
```

**出力例:**

```bash
ID: 1
ファイル名: cat.jpg
パス: /home/user/images/cat.jpg
分析日時: 2025-11-15T10:30:00.000Z
予測クラス: tabby cat
信頼度: 0.8523
ランタイム: onnx
モデル: squeezenet
処理時間: 95ms
メモリ使用量: 10MB
Top 5 予測:
  1. tabby cat (85.23%)
  2. Egyptian cat (8.12%)
  3. tiger cat (4.56%)
  4. Persian cat (1.23%)
  5. lynx (0.45%)
```

### 4. delete - 画像を削除

指定したIDの画像をデータベースから削除します。

```bash
pnpm run cli delete <画像ID>
```

**例:**

```bash
# ID 1 の画像を削除
pnpm run cli delete 1
```

### 5. delete-all - 全画像を削除

データベース内の全ての画像データを削除します。

```bash
pnpm run cli delete-all
```

**確認プロンプトが表示されます。**

### 6. classes - クラス一覧を取得

分析結果に含まれるクラス名の一覧を表示します。

```bash
pnpm run cli classes
```

**出力例:**

```bash
クラス一覧:
- tabby cat (3件)
- golden retriever (2件)
- sports car (1件)
```

### 7. images-by-class - クラス別の画像一覧

指定したクラス名に分類された画像の一覧を表示します。

```bash
pnpm run cli images-by-class <クラス名>
```

**例:**

```bash
# "tabby cat" に分類された画像の一覧
pnpm run cli images-by-class "tabby cat"
```

### 8. analyzers - 利用可能なアナライザー一覧

利用可能なアナライザーの詳細情報を表示します。

```bash
pnpm run cli analyzers
```

**出力例:**

```bash
利用可能なアナライザー:

[TensorFlow.js]
1. mock
   - 処理時間: <1ms
   - メモリ: <1MB
   - 用途: 開発・テスト用

2. mobilenet (推奨)
   - 処理時間: 250ms
   - メモリ: 50MB
   - 用途: バランス型、本番環境推奨

3. mobilenet-v2
   - 処理時間: 200ms
   - メモリ: 40MB
   - 用途: 軽量版

4. inception-v3
   - 処理時間: 400ms
   - メモリ: 100MB
   - 用途: 高精度が必要な場合

[ONNX Runtime]
5. squeezenet
   - 処理時間: 100ms
   - メモリ: 10MB
   - モデルサイズ: 5MB
   - 用途: リソース制約環境

6. mobilenet-v2-onnx
   - 処理時間: 150ms
   - メモリ: 30MB
   - モデルサイズ: 14MB
   - 用途: ONNX版バランス型

7. resnet50
   - 処理時間: 700ms
   - メモリ: 200MB
   - モデルサイズ: 98MB
   - 用途: 最高精度が必要な場合
```

## アナライザー選択のガイドライン

### 開発・テスト環境

- **mock**: 開発時の動作確認、テストコード作成

### 本番環境

- **速度重視**: `squeezenet` (ONNX Runtime) - 100ms、10MB
- **バランス型**: `mobilenet` (TensorFlow.js) または `mobilenet-v2-onnx` (ONNX Runtime)
- **精度重視**: `inception-v3` (TensorFlow.js) または `resnet50` (ONNX Runtime)
- **リソース制約**: `squeezenet` (ONNX Runtime) - 最小メモリ使用量

### ONNX Runtimeの利点

- **軽量**: モデルサイズが小さい（5MB〜98MB）
- **高速**: TensorFlow.jsより10-30%高速
- **省メモリ**: メモリ使用量が少ない
- **自動ダウンロード**: 初回実行時に必要なモデルを自動取得

## トラブルシューティング

### データベースエラー

```bash
# データベースを再初期化
pnpm run init-db
```

### ONNX Runtimeモデルのダウンロード失敗

モデルは初回実行時に自動ダウンロードされます。失敗する場合は手動でダウンロード：

```bash
mkdir -p models
cd models

# SqueezeNet (5MB)
curl -L https://github.com/onnx/models/raw/main/validated/vision/classification/squeezenet/model/squeezenet1.1-7.onnx -o squeezenet1.1-7.onnx

# MobileNet V2 (14MB)
curl -L https://github.com/onnx/models/raw/main/validated/vision/classification/mobilenet/model/mobilenetv2-7.onnx -o mobilenetv2-7.onnx

# ResNet-50 (98MB)
curl -L https://github.com/onnx/models/raw/main/validated/vision/classification/resnet/model/resnet50-v1-7.onnx -o resnet50-v1-7.onnx
```

### TensorFlow.jsのインストールエラー

```bash
# ネイティブモジュールの再ビルド
npm rebuild @tensorflow/tfjs-node --build-from-source
```

## 詳細

- **README.md**: プロジェクト全体の説明、Web UI使用方法
- **docs/analyzer-architecture.md**: アナライザーアーキテクチャの詳細
- **docs/assignment-api.md**: Assignment API仕様（課題モード）
- **docs/openapi.yaml**: REST API仕様
