# ローカル開発環境セットアップ

Docker を使用しない場合のローカル開発環境のセットアップ方法です。

> **推奨**: 環境構築の複雑さを避けるため、[Docker環境](../README.md#セットアップ)の使用を強く推奨します。

## 共通要件

### Node.js バージョン管理

**推奨バージョン: Node.js 20.x LTS**

Node.js のバージョン管理には以下のツールを推奨します：

#### nvm (Node Version Manager)

```bash
# nvmのインストール (macOS/Linux)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Node.js 20 LTSをインストール
nvm install 20
nvm use 20
nvm alias default 20

# バージョン確認
node -v  # v20.x.x
```

#### nodenv

```bash
# nodenvのインストール (Homebrew)
brew install nodenv

# Node.js 20.xをインストール
nodenv install 20.18.0
nodenv global 20.18.0

# バージョン確認
node -v  # v20.18.0
```

#### Windows (nvm-windows)

WSL2を使用しない場合：

```powershell
# nvm-windowsをダウンロード・インストール
# https://github.com/coreybutler/nvm-windows/releases

# Node.js 20 LTSをインストール
nvm install 20
nvm use 20

# バージョン確認
node -v
```

### pnpm のインストール

```bash
# Node.js 20.x がインストール済みの状態で
npm install -g pnpm@9

# バージョン確認
pnpm -v  # 9.x.x
```

---

## プラットフォーム別セットアップ

### Windows (WSL2)

**Windows では WSL2 (Windows Subsystem for Linux 2) の使用を強く推奨します。**

#### WSL2 のセットアップ

1. **WSL2 を有効化**

```powershell
# PowerShell を管理者権限で実行
wsl --install

# 再起動後、Ubuntuをインストール
wsl --install -d Ubuntu-22.04
```

2. **WSL2内でUbuntu環境をセットアップ**

WSL2内のUbuntuターミナルで以下を実行：

```bash
# システムパッケージを更新
sudo apt update && sudo apt upgrade -y

# ビルドツールをインストール
sudo apt install -y build-essential python3 git

# nvmをインストール
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc

# Node.js 20 LTSをインストール
nvm install 20
nvm use 20
nvm alias default 20

# pnpmをインストール
npm install -g pnpm@9
```

3. **リポジトリをクローン**

```bash
cd ~
git clone <repository-url>
cd image-classifier-imagenet

# 依存関係をインストール
pnpm install

# データベースを初期化
pnpm db:init

# 開発サーバーを起動
pnpm dev
```

#### Windows + WSL2 の利点

- ✅ Linuxネイティブのビルドツールを使用可能
- ✅ ネイティブモジュール（better-sqlite3, TensorFlow.js）のビルドが容易
- ✅ パフォーマンスが良い
- ✅ Dockerとの親和性が高い

#### Windows ネイティブ環境（非推奨）

WSL2を使用しない場合は、[Windows ネイティブ環境セットアップ](./windows-native-setup.md)を参照してください。

---

### macOS

#### 前提条件

- macOS 11 (Big Sur) 以降
- Homebrew がインストール済み

#### セットアップ手順

1. **Command Line Tools をインストール**

```bash
xcode-select --install
```

2. **Homebrew で必要なツールをインストール**

```bash
# Homebrewがインストールされていない場合
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 必要なパッケージをインストール
brew install python@3 pkg-config cairo pango libpng jpeg giflib librsvg
```

3. **nvm または nodenv で Node.js をインストール**

```bash
# 方法1: nvm
brew install nvm
nvm install 20
nvm use 20

# 方法2: nodenv
brew install nodenv
nodenv install 20.18.0
nodenv global 20.18.0
```

4. **pnpm をインストール**

```bash
npm install -g pnpm@9
```

5. **リポジトリをクローンしてセットアップ**

```bash
git clone <repository-url>
cd image-classifier-imagenet

# 依存関係をインストール
pnpm install

# データベースを初期化
pnpm db:init

# 開発サーバーを起動
pnpm dev
```

#### macOS でのトラブルシューティング

**better-sqlite3 のビルドエラー**

```bash
# pkg-configとcairoを再インストール
brew reinstall pkg-config cairo

# better-sqlite3を再ビルド
npm rebuild better-sqlite3
```

**TensorFlow.js のビルドエラー**

```bash
# TensorFlow.jsを再インストール
pnpm remove @tensorflow/tfjs-node
pnpm add @tensorflow/tfjs-node
```

---

### Linux (Ubuntu/Debian)

#### 前提条件

- Ubuntu 20.04 LTS 以降
- Debian 11 (Bullseye) 以降

#### セットアップ手順

1. **システムパッケージを更新**

```bash
sudo apt update && sudo apt upgrade -y
```

2. **ビルドツールと依存関係をインストール**

```bash
sudo apt install -y \
  build-essential \
  python3 \
  python3-pip \
  git \
  pkg-config \
  libcairo2-dev \
  libjpeg-dev \
  libpango1.0-dev \
  libgif-dev \
  librsvg2-dev
```

3. **nvm で Node.js をインストール**

```bash
# nvmをインストール
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# シェルを再起動
source ~/.bashrc

# Node.js 20 LTSをインストール
nvm install 20
nvm use 20
nvm alias default 20

# バージョン確認
node -v  # v20.x.x
```

4. **pnpm をインストール**

```bash
npm install -g pnpm@9
```

5. **リポジトリをクローンしてセットアップ**

```bash
git clone <repository-url>
cd image-classifier-imagenet

# 依存関係をインストール
pnpm install

# データベースを初期化
pnpm db:init

# 開発サーバーを起動
pnpm dev
```

#### Linux でのトラブルシューティング

**権限エラー**

```bash
# npm/pnpmのグローバルディレクトリを変更
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'

# ~/.bashrc または ~/.zshrc に追加
export PATH=~/.npm-global/bin:$PATH

# シェルを再起動
source ~/.bashrc
```

**ネイティブモジュールのビルドエラー**

```bash
# ビルドツールを再インストール
sudo apt install --reinstall build-essential python3

# ネイティブモジュールを再ビルド
npm rebuild better-sqlite3
npm rebuild @tensorflow/tfjs-node --build-from-source
```

---

## 共通トラブルシューティング

### Node.js バージョンの確認

```bash
node -v    # v20.x.x であることを確認
pnpm -v    # 9.x.x であることを確認
```

### ネイティブモジュールの再ビルド

Node.js バージョンを変更した後は、必ずネイティブモジュールを再ビルドしてください：

```bash
# node_modules を削除
rm -rf node_modules pnpm-lock.yaml

# 再インストール
pnpm install

# ネイティブモジュールを再ビルド
npm rebuild better-sqlite3
npm rebuild @tensorflow/tfjs-node --build-from-source || true

# データベースを再初期化
pnpm db:init
```

### TensorFlow.js の問題

TensorFlow.js のネイティブアドオンでエラーが発生する場合、ONNX Runtime アナライザーの使用を検討してください：

```bash
# Web UIで「SqueezeNet (ONNX)」「MobileNet V2 (ONNX)」を選択

# CLIでONNXアナライザーを指定
pnpm cli register --image test-images/cat.jpg --analyzer squeezenet-onnx
```

ONNX Runtime アナライザーはネイティブコンパイルが不要で、すべてのプラットフォームで安定して動作します。

---

## 開発コマンド

```bash
# 開発サーバーを起動
pnpm dev

# 本番ビルド
pnpm build

# ビルド結果をプレビュー
pnpm preview

# テストを実行
pnpm test

# Linter
pnpm lint

# Formatter
pnpm format

# データベースを初期化
pnpm db:init

# CLI コマンド
pnpm cli list
pnpm cli register --image test-images/cat.jpg --analyzer mobilenet
```

---

## Docker への移行

ローカル環境でのトラブルが解決しない場合、Docker環境への移行を検討してください：

```bash
# Dockerをインストール
# https://docs.docker.com/get-docker/

# Docker Composeでアプリケーションを起動
docker compose up -d

# ブラウザで http://localhost:4321 を開く
```

Docker環境の詳細は[README.md](../README.md)を参照してください。
