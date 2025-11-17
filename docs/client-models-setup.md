# クライアント側画像分析モデルのダウンロード手順

クライアント実行モードでは、ONNX モデルファイルをブラウザで実行します。
以下の手順でモデルファイルをダウンロードしてください。

## 自動ダウンロード（推奨）

```bash
pnpm run download:models
```

## 手動ダウンロード

### SqueezeNet（軽量・推奨）

```bash
cd public/models
curl -L -o squeezenet1.1-7.onnx \
  "https://github.com/onnx/models/raw/main/validated/vision/classification/squeezenet/model/squeezenet1.1-7.onnx"
```

**サイズ**: 約 5MB  
**精度**: 中  
**速度**: 高速

### MobileNetV2

```bash
cd public/models
curl -L -o mobilenetv2-12.onnx \
  "https://github.com/onnx/models/raw/main/validated/vision/classification/mobilenet/model/mobilenetv2-12.onnx"
```

**サイズ**: 約 13MB  
**精度**: 高  
**速度**: 中速

### ResNet-50

```bash
cd public/models
curl -L -o resnet50-v2-7.onnx \
  "https://github.com/onnx/models/raw/main/validated/vision/classification/resnet/model/resnet50-v2-7.onnx"
```

**サイズ**: 約 98MB  
**精度**: 最高  
**速度**: 低速（初回DLに時間がかかる）

## デプロイ時の注意

Render.com などにデプロイする際は、ビルドスクリプトでモデルをダウンロードするか、
Docker イメージに含める必要があります。

詳細は `docs/render-deployment.md` を参照してください。
