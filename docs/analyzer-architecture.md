# 画像分析アーキテクチャ

## 概要

本プロジェクトでは、Strategy Patternを採用した拡張可能な画像分析アーキテクチャを実装しています。
複数の分析器実装を簡単に切り替えることができ、開発環境と本番環境で異なる分析器を使用できます。

**対応ランタイム:**

- **TensorFlow.js**: 4種類のアナライザー（Mock、MobileNet V3、MobileNet V2、Inception V3）
- **ONNX Runtime**: 3種類のアナライザー（SqueezeNet、MobileNet V2、ResNet-50）

合計7種類のアナライザーから用途に応じて選択可能です。

## アーキテクチャ

### クラス図

```bash
BaseAnalyzer (抽象クラス)
│
├── TensorFlow.js Runtime
│   ├── MockAnalyzer
│   ├── MobileNetAnalyzer (MobileNet V3)
│   ├── MobileNetV2Analyzer
│   └── InceptionV3Analyzer
│
└── ONNX Runtime
    ├── OnnxBaseAnalyzer (抽象基底クラス)
    │   ├── SqueezeNetOnnxAnalyzer
    │   ├── MobileNetV2OnnxAnalyzer
    │   └── ResNet50OnnxAnalyzer

AnalyzerFactory
├── getAnalyzer(type, config)
├── getDefaultAnalyzerType()
└── getAvailableAnalyzers()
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

TensorFlow.jsの事前学習済みMobileNet V3モデルを使用した実用的な画像分類器。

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

#### 4. MobileNetV2Analyzer (src/lib/analyzers/mobilenet-v2-analyzer.ts)

軽量版MobileNetアナライザー。

**特徴:**

- MobileNet V2アーキテクチャ
- より少ないメモリ使用量
- バランス型の速度と精度

**パフォーマンス:**

- 初期化: 2-4秒
- 分析速度: 80-250ms/画像
- メモリ使用量: 約40-80MB

#### 5. InceptionV3Analyzer (src/lib/analyzers/inception-v3-analyzer.ts)

Google Inception V3モデルを使用した高精度アナライザー。

**特徴:**

- Inception V3アーキテクチャ
- 高精度な画像分類
- より大きなモデルサイズ

**パフォーマンス:**

- 初期化: 3-6秒
- 分析速度: 300-500ms/画像
- メモリ使用量: 約100-150MB

#### 6. OnnxBaseAnalyzer (src/lib/analyzers/onnx-base-analyzer.ts)

ONNX Runtimeベースのアナライザーの抽象基底クラス。

**特徴:**

- ONNX Runtime Nodeを使用
- モデルの自動ダウンロード機能（ONNX Model Zoo）
- ImageNetラベルの自動ロード
- GPU警告の抑制設定

**共通機能:**

- モデルファイルの自動ダウンロードとキャッシング
- 前処理（リサイズ、正規化、テンソル変換）
- Top-K予測
- パフォーマンス計測

#### 7. SqueezeNetOnnxAnalyzer (src/lib/analyzers/squeezenet-onnx-analyzer.ts)

超軽量なSqueezeNetモデル（ONNX形式）。

**特徴:**

- 最小のモデルサイズ（5MB）
- 最速の推論速度
- ONNX Model Zooから自動ダウンロード

**パフォーマンス:**

- 初期化: 1秒
- 分析速度: 50-150ms/画像
- メモリ使用量: 約5-10MB
- モデルサイズ: 5MB

#### 8. MobileNetV2OnnxAnalyzer (src/lib/analyzers/mobilenet-v2-onnx-analyzer.ts)

MobileNet V2のONNX版。

**特徴:**

- バランス型のモデル
- TensorFlow版より高速
- ONNX Model Zooから自動ダウンロード

**パフォーマンス:**

- 初期化: 1.5秒
- 分析速度: 80-200ms/画像
- メモリ使用量: 約15-30MB
- モデルサイズ: 14MB

#### 9. ResNet50OnnxAnalyzer (src/lib/analyzers/resnet50-onnx-analyzer.ts)

深層残差ネットワークResNet-50（ONNX形式）。

**特徴:**

- 最高精度のモデル
- 50層の深層ネットワーク
- ONNX Model Zooから自動ダウンロード

**パフォーマンス:**

- 初期化: 2.5秒
- 分析速度: 500-1000ms/画像
- メモリ使用量: 約100-200MB
- モデルサイズ: 98MB

#### 10. AnalyzerFactory (src/lib/analyzers/factory.ts)

分析器のインスタンス化と管理を担当。

**主要機能:**

- `getAnalyzer(type?, config?)`: 新しい分析器インスタンスを作成
- `getDefaultAnalyzerType()`: デフォルトの分析器タイプを取得
- `getAvailableAnalyzers()`: 利用可能な分析器のリスト（7種類）

**対応アナライザータイプ:**

```typescript
type AnalyzerType =
  | 'mock'
  | 'mobilenet' // MobileNet V3 (TensorFlow)
  | 'mobilenet-v2' // MobileNet V2 (TensorFlow)
  | 'inception-v3' // Inception V3 (TensorFlow)
  | 'squeezenet-onnx' // SqueezeNet (ONNX)
  | 'mobilenet-v2-onnx' // MobileNet V2 (ONNX)
  | 'resnet50-onnx'; // ResNet-50 (ONNX)
```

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
import { getAnalyzer } from '@/lib/analyzers/factory';

// デフォルトの分析器を取得（環境に応じて自動選択）
const analyzer = getAnalyzer();

// 初期化（初回のみ）
await analyzer.initialize();

// 画像を分析
const result = await analyzer.analyze('/path/to/image.jpg');
console.log(result.predictedClass, result.confidence);

// クリーンアップ
await analyzer.cleanup();
```

### 特定の分析器を指定

```typescript
import { getAnalyzer } from '@/lib/analyzers/factory';

// ONNX SqueezeNetを使用（高速）
const analyzer = getAnalyzer('squeezenet-onnx', {
  topK: 3,
  minConfidence: 0.5,
});

await analyzer.initialize();
const result = await analyzer.analyze('/path/to/image.jpg');

// ResNet-50を使用（高精度）
const preciseAnalyzer = getAnalyzer('resnet50-onnx');
await preciseAnalyzer.initialize();
const preciseResult = await preciseAnalyzer.analyze('/path/to/image.jpg');
```

### CLIでの使用

```bash
# デフォルトのアナライザーで登録
pnpm cli register --image test.jpg

# 特定のアナライザーを指定
pnpm cli register --image test.jpg --analyzer squeezenet-onnx

# 利用可能なアナライザー一覧を表示
pnpm cli analyzers
```

### Web UIでの使用

Web UIでは、画像アップロード時にモデルを選択できます：

1. 「画像を登録」モーダルを開く
2. 「拡張モード」タブを選択
3. ドロップダウンから7種類のモデルを選択
4. 画像をアップロードして分析

**モデル選択の目安:**

- **高速重視**: SqueezeNet (ONNX)
- **バランス重視**: MobileNet V2 (ONNX)
- **精度重視**: ResNet-50 (ONNX) または Inception V3
- **開発/テスト**: Mock Analyzer

## 実装コスト分析

### TensorFlow.js アナライザー

| アナライザー | 開発時間 | パッケージサイズ | メモリ | 初期化 | 分析速度 | 精度 |
| ------------ | -------- | ---------------- | ------ | ------ | -------- | ---- |
| Mock         | 2時間    | 0MB              | <1MB   | <1ms   | <1ms     | 低   |
| MobileNet V3 | 3時間    | ~95MB            | 50MB   | 3.2s   | 250ms    | 中   |
| MobileNet V2 | 2時間    | ~95MB            | 40MB   | 2.8s   | 200ms    | 中   |
| Inception V3 | 3時間    | ~95MB            | 100MB  | 4.5s   | 400ms    | 高   |

### ONNX Runtime アナライザー

| アナライザー        | 開発時間 | モデルサイズ | メモリ | 初期化 | 分析速度 | 精度 |
| ------------------- | -------- | ------------ | ------ | ------ | -------- | ---- |
| SqueezeNet          | 4時間    | 5MB          | 10MB   | 1.0s   | 100ms    | 中   |
| MobileNet V2 (ONNX) | 3時間    | 14MB         | 30MB   | 1.5s   | 150ms    | 中   |
| ResNet-50           | 4時間    | 98MB         | 200MB  | 2.5s   | 700ms    | 高   |

**ONNX Runtimeの利点:**

- ✅ モデルの自動ダウンロード機能
- ✅ TensorFlow.jsより高速な推論
- ✅ 低メモリフットプリント
- ✅ クロスプラットフォーム対応

## 将来の拡張候補

### 1. より高度なONNXモデル

- **EfficientNet (ONNX)**: MobileNetより高精度で効率的
- **YOLO (ONNX)**: 物体検出対応
- **Transformer系モデル**: Vision Transformerなど

### 2. GPU加速対応

- ONNX Runtime GPU版の統合
- CUDA対応による高速化
- 複数GPU対応

### 3. カスタムモデル対応

- PyTorchモデルのONNX変換パイプライン
- 独自データセットでの学習サポート
- モデルの量子化・最適化

## パフォーマンスベンチマーク

### テスト環境

- CPU: Intel Core i7 (4コア)
- RAM: 16GB
- Node.js: v20.x
- 画像: 1920x1080 JPEG

### 結果

| 分析器              | ランタイム   | 初期化 | 1画像 | 10画像 | メモリ |
| ------------------- | ------------ | ------ | ----- | ------ | ------ |
| Mock                | -            | <1ms   | <1ms  | 5ms    | <1MB   |
| MobileNet V3        | TensorFlow   | 3.2s   | 250ms | 2.5s   | 50MB   |
| MobileNet V2        | TensorFlow   | 2.8s   | 200ms | 2.0s   | 40MB   |
| Inception V3        | TensorFlow   | 4.5s   | 400ms | 4.0s   | 100MB  |
| SqueezeNet          | ONNX Runtime | 1.0s   | 100ms | 1.0s   | 10MB   |
| MobileNet V2 (ONNX) | ONNX Runtime | 1.5s   | 150ms | 1.5s   | 30MB   |
| ResNet-50 (ONNX)    | ONNX Runtime | 2.5s   | 700ms | 7.0s   | 200MB  |

## 推奨設定

### 開発環境での推奨設定

```bash
export NODE_ENV=development
# mockが自動選択される（高速開発サイクル）
```

### テスト環境での推奨設定

```bash
export NODE_ENV=test
# mockが自動選択される（高速テスト実行）
```

### 本番環境

```bash
export NODE_ENV=production
# mobilenetが自動選択される

# または特定のアナライザーを指定
export ANALYZER_TYPE=squeezenet-onnx    # 高速重視
export ANALYZER_TYPE=mobilenet-v2-onnx  # バランス重視
export ANALYZER_TYPE=resnet50-onnx      # 精度重視
```

### 用途別推奨アナライザー

**開発/テスト:**

- Mock Analyzer - 最速、TensorFlow依存なし

**高速レスポンス重視:**

- SqueezeNet (ONNX) - 100ms、モデル5MB

**バランス重視:**

- MobileNet V2 (ONNX) - 150ms、モデル14MB

**高精度重視:**

- ResNet-50 (ONNX) - 700ms、最高精度
- Inception V3 (TensorFlow) - 400ms、高精度

**リソース制約環境:**

- SqueezeNet (ONNX) - 最小メモリ10MB

## トラブルシューティング

### TensorFlow.jsのインストールエラー

```bash
# ネイティブモジュールの再ビルドが必要な場合
npm rebuild @tensorflow/tfjs-node --build-from-source
```

### ONNX Runtimeのインストールエラー

```bash
# onnxruntime-nodeの再インストール
pnpm add onnxruntime-node
```

### モデルダウンロードエラー

ONNXモデルは初回実行時に自動ダウンロードされます。失敗する場合：

```bash
# modelsディレクトリを確認
ls -lh models/

# 手動でダウンロード（例: SqueezeNet）
mkdir -p models
curl -L https://github.com/onnx/models/raw/main/validated/vision/classification/squeezenet/model/squeezenet1.1-7.onnx \
  -o models/squeezenet1.1-7.onnx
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
