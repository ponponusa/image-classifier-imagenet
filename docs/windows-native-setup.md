# Windows ネイティブ環境セットアップ（非推奨）

> **警告**: Windows ネイティブ環境でのセットアップは非常に複雑です。
> **WSL2** または **Docker** の使用を強く推奨します。

このドキュメントは、WSL2やDockerを使用できない場合の最終手段として参照してください。

## 前提条件

- Windows 10 (バージョン 1903 以降) または Windows 11
- 管理者権限
- **Node.js 20.x LTS** (Node.js 24は非対応)

## セットアップ手順

### 1. Node.js 20.x LTS のインストール

**重要**: TensorFlow.js は Node.js 24 のプリビルド済みバイナリを提供していません。必ず Node.js 20.x を使用してください。

1. [Node.js 20 LTS](https://nodejs.org/en/download/) をダウンロード
2. インストーラーを実行
3. "Tools for Native Modules" のチェックボックスをオンにする（推奨）
4. インストール完了後、PowerShellを再起動

```powershell
# バージョン確認
node -v  # v20.x.x であることを確認
```

### 2. Visual Studio Build Tools のインストール

ネイティブモジュール（better-sqlite3, TensorFlow.js）のビルドに必要です。

1. [Visual Studio Build Tools 2022](https://visualstudio.microsoft.com/downloads/) をダウンロード
2. インストーラーを実行
3. 「C++によるデスクトップ開発」ワークロードを選択
4. インストール（数GBのダウンロードが必要）

### 3. node-gyp のインストール

```powershell
# PowerShellを管理者権限で実行
npm install -g node-gyp
npm install -g pnpm@9
```

### 4. プロジェクトのセットアップ

```powershell
# リポジトリをクローン
git clone <repository-url>
cd image-classifier-imagenet

# 依存関係をインストール
pnpm install

# better-sqlite3を再ビルド（必須）
npm rebuild better-sqlite3

# TensorFlow.jsを再インストール（プリビルド済みバイナリを取得）
pnpm remove @tensorflow/tfjs-node
pnpm add @tensorflow/tfjs-node

# データベースを初期化
pnpm db:init

# 開発サーバーを起動
pnpm dev
```

## トラブルシューティング

### better-sqlite3 のビルドエラー

```powershell
# エラーメッセージ: "node-gyp not found"
npm install -g node-gyp

# エラーメッセージ: "MSBuild not found"
# → Visual Studio Build Tools を再インストール

# 再ビルドを試行
npm rebuild better-sqlite3
```

### TensorFlow.js のネイティブアドオンエラー

```powershell
Error: The module 'tfjs_binding.node' was compiled against a different Node.js version
```

**原因**: Node.js のバージョンが一致していない、またはプリビルド済みバイナリが見つからない

**解決方法**:

```powershell
# 方法1: プリビルド済みバイナリを強制再インストール（推奨）
pnpm remove @tensorflow/tfjs-node
pnpm add @tensorflow/tfjs-node

# 方法2: Node.js 20 であることを確認
node -v  # v20.x.x でない場合は再インストール

# 方法3: 完全にクリーンアップして再セットアップ
Remove-Item -Recurse -Force node_modules
Remove-Item pnpm-lock.yaml
pnpm install
npm rebuild better-sqlite3
```

### Node.js バージョン変更後のエラー

Node.js のバージョンを変更した場合、ネイティブモジュールの再ビルドが必須です：

```powershell
# 1. node_modules を完全削除
Remove-Item -Recurse -Force node_modules
Remove-Item pnpm-lock.yaml

# 2. 再インストール
pnpm install

# 3. ネイティブモジュールを再ビルド
npm rebuild better-sqlite3

# 4. データベースを再初期化
pnpm db:init
```

### PowerShell での日本語文字化け

CLI コマンドの出力が文字化けする場合：

**一時的な対処**:

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001
```

**恒久的な対処**:

```powershell
# PowerShell プロファイルを開く
notepad $PROFILE

# 以下を追加して保存
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
```

または **Windows Terminal** を使用すると、自動的にUTF-8が適用されます（推奨）。

## ONNX Runtime アナライザーの使用（推奨）

TensorFlow.js のネイティブアドオンでトラブルが続く場合、ONNX Runtime アナライザーの使用を検討してください。

**利点**:

- ✅ ネイティブコンパイル不要
- ✅ プリビルド済みバイナリが利用可能
- ✅ Node.js 24 でも動作
- ✅ Windows環境で安定動作

**使用方法**:

```powershell
# Web UIで「SqueezeNet (ONNX)」「MobileNet V2 (ONNX)」「ResNet-50 (ONNX)」を選択

# CLIで使用
pnpm cli register --image test-images/cat.jpg --analyzer squeezenet-onnx
pnpm cli register --image test-images/cat.jpg --analyzer mobilenet-v2-onnx
```

## 推奨環境への移行

Windows ネイティブ環境でのトラブルが解決しない場合、以下の環境への移行を強く推奨します：

### WSL2 への移行

```powershell
# PowerShellを管理者権限で実行
wsl --install

# 再起動後、Ubuntuをインストール
wsl --install -d Ubuntu-22.04

# WSL2内でセットアップ
# 詳細: docs/local-development.md の「Windows (WSL2)」セクション
```

### Docker への移行

```powershell
# Docker Desktop for Windowsをインストール
# https://docs.docker.com/desktop/install/windows-install/

# プロジェクトルートで実行
docker compose up -d

# ブラウザで http://localhost:4321 を開く
```

Docker環境の詳細は [README.md](../README.md) を参照してください。

## 参考リンク

- [Node.js 公式サイト](https://nodejs.org/)
- [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/)
- [TensorFlow.js Windows トラブルシューティング](https://github.com/tensorflow/tfjs/blob/master/tfjs-node/WINDOWS_TROUBLESHOOTING.md)
- [WSL2 インストールガイド](https://docs.microsoft.com/ja-jp/windows/wsl/install)
- [Docker Desktop for Windows](https://docs.docker.com/desktop/install/windows-install/)
