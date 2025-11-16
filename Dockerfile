# ベースイメージ: Node.js 20 LTS (Debian Slim)
FROM node:20-slim

# 作業ディレクトリを設定
WORKDIR /app

# タイムゾーンを設定
ENV TZ=Asia/Tokyo
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

# 必要なビルドツールと依存関係をインストール
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    libcairo2-dev \
    libjpeg-dev \
    libpango1.0-dev \
    libgif-dev \
    tzdata \
    && rm -rf /var/lib/apt/lists/*

# pnpmをグローバルインストール
RUN npm install -g pnpm@9

# package.json と pnpm-lock.yaml をコピー（キャッシュ最適化）
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 依存関係をインストール
RUN pnpm install --frozen-lockfile

# ネイティブモジュールを再ビルド
RUN npm rebuild better-sqlite3
RUN npm rebuild @tensorflow/tfjs-node --build-from-source || true

# アプリケーションのソースコードをコピー
COPY . .

# ワーカーファイルをビルド（開発環境でも必要）
RUN pnpm run build:worker

# エントリーポイントスクリプトを設定
RUN chmod +x docker-entrypoint.sh

# データベースディレクトリを作成
RUN mkdir -p db public/uploads models

# ポート4321を公開
EXPOSE 4321

# エントリーポイントとコマンドを設定
ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["pnpm", "dev", "--host", "0.0.0.0"]
