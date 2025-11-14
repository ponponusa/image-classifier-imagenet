# 画像分析アプリケーション

TensorFlow.jsを使用した画像分類アプリケーション。Web UI、CLI、RESTful APIの3つのインターフェースを提供します。

## 主な機能

- 🖼️ **画像分類**: TensorFlow.js MobileNetによる高精度な画像分類
- 🌐 **Web UI**: Astro + Svelteによるモダンなフロントエンド
- ⌨️ **CLI**: コマンドラインインターフェース
- 🔌 **REST API**: OpenAPI仕様準拠のRESTful API
- 📊 **統計情報**: クラスごとの画像数・信頼度の集計
- 🧪 **テスト**: Vitest、Playwright対応（68テスト）
- 🏗️ **拡張可能**: Strategy Patternによる分析器アーキテクチャ

## 技術スタック

### フロントエンド

- [Astro](https://astro.build/) 4.16.19 - SSRフレームワーク
- [Svelte](https://svelte.dev/) 4.2.20 - UIコンポーネント
- TypeScript 5.9.3

### バックエンド

- Node.js 20.x
- [Kysely](https://kysely.dev/) 0.27.4 - 型安全なSQLクエリビルダー
- SQLite - データベース
- [TensorFlow.js](https://www.tensorflow.org/js) - 機械学習
- [MobileNet](https://github.com/tensorflow/tfjs-models/tree/master/mobilenet) - 事前学習済みモデル

### 開発ツール

- [Vitest](https://vitest.dev/) 2.1.8 - ユニットテスト
- [Playwright](https://playwright.dev/) - E2Eテスト
- [ESLint](https://eslint.org/) - Linter
- [Prettier](https://prettier.io/) - Formatter
- pnpm - パッケージマネージャー

## セットアップ

### 必要要件

- Node.js 20.x 以上
- pnpm 9.x 以上

### インストール

```bash
# リポジトリをクローン
git clone <repository-url>
cd image-classifier-imagenet

# 依存関係をインストール
pnpm install

# データベースを初期化
pnpm db:init
```

### 環境変数（オプション）

```bash
# 使用する画像分析器を指定（デフォルト: 開発環境=mock、本番環境=mobilenet）
export ANALYZER_TYPE=mobilenet  # または mock

# データベースパス（デフォルト: db/analysis.db）
export DATABASE_PATH=db/analysis.db

# ログレベル（デフォルト: info）
export LOG_LEVEL=debug
```

## 使用方法

### Web UI

```bash
# 開発サーバーを起動
pnpm dev

# ブラウザで http://localhost:4321 を開く
```

**主な機能:**

- 画像のアップロードと分析
- 登録済み画像の一覧表示
- クラスごとの統計情報表示
- 画像の削除

### CLI

```bash
# 画像を登録
pnpm cli register --image path/to/image.jpg

# 画像一覧を表示
pnpm cli list

# 特定画像の詳細を表示
pnpm cli get <id>

# クラス統計を表示
pnpm cli classes

# 特定クラスの画像を表示
pnpm cli images-by-class <className>

# 画像を削除
pnpm cli delete <id>

# すべての画像を削除
pnpm cli delete-all --yes
```

詳細は [docs/cli-manual.md](docs/cli-manual.md) を参照。

### REST API

```bash
# APIサーバーを起動
pnpm dev

# APIエンドポイント: http://localhost:4321/api
```

**エンドポイント:**

- `POST /api/upload` - 画像をアップロード・分析
- `GET /api/images` - 画像一覧を取得
- `GET /api/images/:id` - 特定画像の詳細を取得
- `DELETE /api/images/:id` - 画像を削除
- `GET /api/classes` - クラス統計を取得
- `GET /api/classes/:className/images` - 特定クラスの画像一覧を取得

詳細は [docs/openapi.yaml](docs/openapi.yaml) を参照。

## 画像分析アーキテクチャ

本プロジェクトは、Strategy Patternを採用した拡張可能な分析器アーキテクチャを実装しています。

### 利用可能な分析器

#### MockAnalyzer（開発/テスト用）

- **特徴**: ハッシュベースの決定論的分類器
- **速度**: <1ms/画像
- **精度**: 低（テスト用）
- **依存**: なし（TensorFlow不要）
- **用途**: 開発環境、テスト、CI/CD

#### MobileNetAnalyzer（本番用）

- **特徴**: ImageNet事前学習済みMobileNet v2
- **速度**: 100-300ms/画像
- **精度**: 高（1000クラス対応）
- **依存**: @tensorflow/tfjs-node, @tensorflow-models/mobilenet
- **用途**: 本番環境、実用的な画像分類

詳細は [docs/analyzer-architecture.md](docs/analyzer-architecture.md) を参照。

## 開発

### ビルド

```bash
# 本番ビルド
pnpm build

# ビルド結果のプレビュー
pnpm preview
```

### テスト

```bash
# すべてのテストを実行
pnpm test

# ウォッチモード
pnpm test:watch

# カバレッジ
pnpm test:coverage

# E2Eテスト（未実装）
pnpm test:e2e
```

**テスト構成:**

- ユニットテスト: 68テスト
  - データベース: 4テスト
  - APIクライアント: 11テスト
  - 画像分析: 9テスト
  - APIエンドポイント: 20テスト
  - CLIコマンド: 24テスト

### コード品質

```bash
# Linter
pnpm lint

# Formatter（チェック）
pnpm format:check

# Formatter（自動修正）
pnpm format
```

## プロジェクト構成

```bash
image-classifier-imagenet/
├── db/                      # データベースファイル
│   └── schema.sql           # SQLスキーマ定義
├── docs/                    # ドキュメント
│   ├── analyzer-architecture.md  # 分析器アーキテクチャ
│   ├── cli-manual.md        # CLIマニュアル
│   └── openapi.yaml         # API仕様
├── public/                  # 静的ファイル
│   ├── images/              # 静的画像
│   └── uploads/             # アップロードされた画像
├── src/
│   ├── components/          # Svelteコンポーネント
│   ├── layouts/             # Astroレイアウト
│   ├── lib/                 # ライブラリコード
│   │   ├── analyzers/       # 画像分析器
│   │   │   ├── base-analyzer.ts
│   │   │   ├── mock-analyzer.ts
│   │   │   ├── mobilenet-analyzer.ts
│   │   │   └── factory.ts
│   │   ├── api-client.ts    # APIクライアント
│   │   ├── database.ts      # データベース接続
│   │   ├── repository.ts    # データアクセス層
│   │   └── utils/           # ユーティリティ
│   ├── pages/               # Astroページ
│   │   ├── api/             # APIエンドポイント
│   │   └── *.astro          # Webページ
│   ├── scripts/             # CLIスクリプト
│   │   ├── cli.ts           # CLIエントリーポイント
│   │   └── commands/        # CLIコマンド実装
│   └── styles/              # スタイルシート
├── tests/                   # テストコード
│   ├── unit/                # ユニットテスト
│   ├── e2e/                 # E2Eテスト
│   └── fixtures/            # テストフィクスチャ
└── test-images/             # テスト用画像
```

## パフォーマンス

### 画像分析速度

| 分析器    | 初期化 | 1 画像 | 10 画像 | 100 画像 |
| --------- | ------ | ------ | ------- | -------- |
| Mock      | <1ms   | <1ms   | 5ms     | 50ms     |
| MobileNet | 3.2s   | 250ms  | 2.5s    | 25s      |

### メモリ使用量

- MockAnalyzer: <1MB
- MobileNetAnalyzer: 50-100MB

## トラブルシューティング

### TensorFlow.jsのインストールエラー

```bash
# ネイティブモジュールの再ビルド
npm rebuild @tensorflow/tfjs-node --build-from-source
```

### メモリ不足

```bash
# Node.jsヒープサイズを増やす
export NODE_OPTIONS="--max-old-space-size=4096"

# または軽量なMockAnalyzerを使用
export ANALYZER_TYPE=mock
```

### 分析が遅い

MobileNetの設定を調整：

```typescript
// src/lib/analyzers/mobilenet-analyzer.ts
this.model = await mobilenet.load({
  version: 1, // version 2より高速
  alpha: 0.5, // モデルサイズを削減
});
```

## ライセンス

MIT

## 貢献

プルリクエストを歓迎します。大きな変更の場合は、まずissueを開いて変更内容を議論してください。

## 参考資料

- [TensorFlow.js](https://www.tensorflow.org/js)
- [MobileNet Paper](https://arxiv.org/abs/1704.04861)
- [Astro Documentation](https://docs.astro.build/)
- [Svelte Documentation](https://svelte.dev/docs)
- [Kysely Documentation](https://kysely.dev/)
