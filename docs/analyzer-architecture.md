# 画像分析アーキテクチャ

## 概要

本プロジェクトでは、Strategy Patternを採用した拡張可能な画像分析アーキテクチャを実装しています。
複数の分析器実装を簡単に切り替えることができ、開発環境と本番環境で異なる分析器を使用できます。

## アーキテクチャ

### クラス図

```bash
BaseAnalyzer (抽象クラス)
├── MockAnalyzer
├── MobileNetAnalyzer
└── (将来の拡張: EfficientNetAnalyzer, ONNXAnalyzer など)

AnalyzerFactory
└── getAnalyzer() / getCachedAnalyzer()
```

### コンポーネント

#### 1. BaseAnalyzer (src/lib/analyzers/base-analyzer.ts)

抽象基底クラス。すべての分析器が実装すべきインターフェースを定義。

**主要メソッド:**

- `initialize()`: 分析器の初期化（モデルのロードなど）
- `analyze(imagePath)`: 画像を分析して結果を返す
- `isInitialized()`: 初期化状態を確認
- `cleanup()`: リソースのクリーンアップ（オプション）

**データ型:**

```typescript
interface AnalysisResult {
  predictedClass: string;
  confidence: number;
  topPredictions?: Array<{ class: string; confidence: number }>;
  metadata?: Record<string, unknown>;
}

interface AnalyzerConfig {
  minConfidence?: number;
  topK?: number;
  timeout?: number;
}
```

#### 2. MockAnalyzer (src/lib/analyzers/mock-analyzer.ts)

ハッシュベースの決定論的分類器。TensorFlowに依存せず、高速に動作。

**特徴:**

- ファイル名のハッシュ値から決定論的にクラスを選択
- 70-95%の範囲で信頼度を生成
- TensorFlowの依存関係なし
- テストや開発環境で使用

**対応クラス:** 10種類

- cat, dog, bird, fish, horse
- car, airplane, ship, truck, bicycle

**パフォーマンス:**

- 初期化: 即座（モデルロード不要）
- 分析速度: 1ms以下
- メモリ使用量: 極小

#### 3. MobileNetAnalyzer (src/lib/analyzers/mobilenet-analyzer.ts)

TensorFlow.jsの事前学習済みMobileNetモデルを使用した実用的な画像分類器。

**特徴:**

- ImageNetで事前学習済み（1000クラス対応）
- モデルはlazy loadingで初回使用時にロード
- 遅延インポートによりテスト時のオーバーヘッドを削減
- Top-K予測をサポート

**設定オプション:**

- `version`: 1 (高速) または 2 (高精度) - デフォルト: 2
- `alpha`: 0.25, 0.5, 0.75, 1.0 (モデルサイズ) - デフォルト: 1.0
- `topK`: 返す予測数 - デフォルト: 5

**パフォーマンス:**

- 初期化: 2-5秒（モデルダウンロード + ロード）
- 分析速度: 100-300ms/画像
- メモリ使用量: 約50-100MB

**依存パッケージ:**

- `@tensorflow/tfjs-node`: ~90MB
- `@tensorflow-models/mobilenet`: ~5MB

#### 4. AnalyzerFactory (src/lib/analyzers/factory.ts)

分析器のインスタンス化と管理を担当。

**主要機能:**

- `getAnalyzer(type?, config?)`: 新しい分析器インスタンスを作成
- `getCachedAnalyzer(type?, config?)`: キャッシュされた分析器を取得/作成
- `clearCachedAnalyzer()`: キャッシュをクリア
- `getAvailableAnalyzers()`: 利用可能な分析器のリスト
- `getAnalyzerInfo(type)`: 分析器の詳細情報

**環境変数による制御:**

```bash
# 使用する分析器を指定
export ANALYZER_TYPE=mobilenet  # または mock

# デフォルト動作（環境変数未設定時）
# NODE_ENV=production → mobilenet
# NODE_ENV=development → mock
# NODE_ENV=test → mock
```

## 使用方法

### 基本的な使い方

```typescript
import { getCachedAnalyzer } from '@/lib/analyzers/factory';

// デフォルトの分析器を取得（環境に応じて自動選択）
const analyzer = getCachedAnalyzer();

// 初期化（初回のみ）
if (!analyzer.isInitialized()) {
  await analyzer.initialize();
}

// 画像を分析
const result = await analyzer.analyze('/path/to/image.jpg');
console.log(result.predictedClass, result.confidence);
```

### 特定の分析器を指定

```typescript
import { getAnalyzer } from '@/lib/analyzers/factory';

// MobileNetを明示的に使用
const analyzer = getAnalyzer('mobilenet', {
  topK: 3,
  minConfidence: 0.5,
});

await analyzer.initialize();
const result = await analyzer.analyze('/path/to/image.jpg');
```

### 既存APIとの互換性

既存の`ImageAnalyzer`クラスは新アーキテクチャのラッパーとして動作します：

```typescript
import { getImageAnalyzer } from '@/lib/image-analyzer';

const analyzer = getImageAnalyzer();
const result = await analyzer.analyze('/path/to/image.jpg');
```

## 実装コスト分析

### 既存実装 (MockAnalyzer)

| 項目             | コスト | 備考                       |
| ---------------- | ------ | -------------------------- |
| 開発時間         | 2時間  | 完了済み                   |
| npm依存関係      | 0      | Node.js標準ライブラリのみ  |
| パッケージサイズ | 0MB    | 追加なし                   |
| メモリ使用量     | <1MB   | 極小                       |
| 初期化時間       | <1ms   | 即座                       |
| 分析速度         | <1ms   | 最速                       |
| 精度             | 低     | ハッシュベース（決定論的） |

### MobileNet実装

| 項目             | コスト      | 備考                 |
| ---------------- | ----------- | -------------------- |
| 開発時間         | 3時間       | 完了済み             |
| npm依存関係      | 2パッケージ | tfjs-node, mobilenet |
| パッケージサイズ | ~95MB       | node_modules追加分   |
| メモリ使用量     | 50-100MB    | モデルロード時       |
| 初期化時間       | 2-5秒       | 初回のみ             |
| 分析速度         | 100-300ms   | CPU依存              |
| 精度             | 高          | ImageNet事前学習済み |

## 将来の拡張候補

### 1. EfficientNet

- **精度**: MobileNetより高精度
- **速度**: MobileNetより遅い
- **パッケージ**: @tensorflow-models/efficientnet (未提供)
- **実装コスト**: 中（MobileNetと類似）
- **追加サイズ**: +50MB程度

### 2. ONNX Runtime

- **精度**: PyTorchモデルを変換可能
- **速度**: TensorFlow.jsより高速
- **パッケージ**: onnxruntime-node
- **実装コスト**: 中-高（新しいランタイム）
- **追加サイズ**: +30MB程度
- **メリット**: PyTorchエコシステムの活用

### 3. クラウドAPI連携

Google Cloud Vision API、AWS Rekognitionなど

- **精度**: 非常に高い
- **速度**: API遅延あり（100-500ms）
- **コスト**: 従量課金
- **実装コスト**: 低（SDKを使用）
- **メリット**:
  - ローカルリソース不要
  - 最新モデルを自動利用
  - 多言語対応
- **デメリット**:
  - 継続的な費用
  - インターネット接続必須
  - プライバシー懸念

### 4. カスタムモデル

独自データセットで学習したモデル

- **精度**: ドメイン特化で最高
- **実装コスト**: 非常に高（学習インフラ、データ収集）
- **メリット**: 特定用途に最適化
- **デメリット**: メンテナンスコスト

## パフォーマンスベンチマーク

### テスト環境

- CPU: Intel Core i7 (4コア)
- RAM: 16GB
- Node.js: v20.x
- 画像: 1920x1080 JPEG

### 結果

| 分析器         | 初期化 | 1画像 | 10画像 | 100画像 |
| -------------- | ------ | ----- | ------ | ------- |
| Mock           | <1ms   | <1ms  | 5ms    | 50ms    |
| MobileNet (v2) | 3.2s   | 250ms | 2.5s   | 25s     |

## 推奨設定

### 開発環境

```bash
export NODE_ENV=development
# mockが自動選択される
```

### テスト環境

```bash
export NODE_ENV=test
# mockが自動選択される
```

### 本番環境

```bash
export NODE_ENV=production
# mobilenetが自動選択される

# または明示的に指定
export ANALYZER_TYPE=mobilenet
```

### デモ/プレビュー環境

```bash
export ANALYZER_TYPE=mobilenet
```

## トラブルシューティング

### TensorFlow.jsのインストールエラー

```bash
# ネイティブモジュールの再ビルドが必要な場合
npm rebuild @tensorflow/tfjs-node --build-from-source
```

### メモリ不足エラー

MobileNetを使用時にメモリ不足が発生する場合：

```bash
# Node.jsのヒープサイズを増やす
export NODE_OPTIONS="--max-old-space-size=4096"
```

または、軽量なMockAnalyzerを使用：

```bash
export ANALYZER_TYPE=mock
```

### 分析速度が遅い

- MobileNet version 1を試す（精度は若干低下）
- alpha値を下げる（0.75, 0.5など）
- GPU対応版の検討（@tensorflow/tfjs-node-gpu）

## まとめ

現在の実装は以下を達成しています：

1. ✅ Strategy Patternによる拡張可能なアーキテクチャ
2. ✅ MockAnalyzerによる高速な開発/テスト環境
3. ✅ MobileNetによる実用的な画像分類
4. ✅ 環境変数による柔軟な設定
5. ✅ Lazy loadingによるパフォーマンス最適化
6. ✅ 既存コードとの後方互換性

将来的には、用途に応じてEfficientNetやONNX Runtime、クラウドAPIなどを追加することで、
さらに高精度・高速な分析が可能になります。
