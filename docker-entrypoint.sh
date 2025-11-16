#!/bin/sh
set -e

# 環境変数をログ出力（デバッグ用）
echo "=== Environment Variables ==="
echo "RENDER: $RENDER"
echo "DATABASE_PATH: $DATABASE_PATH"
echo "NODE_ENV: $NODE_ENV"
echo "============================="

# 開発環境でワーカーファイルをビルド（ソースコードマウント対応）
if [ "$NODE_ENV" = "development" ]; then
    echo "Building worker file for development environment..."
    pnpm run build:worker || echo "Worker build failed, will try at runtime"
fi

# Render環境で統合ディスク使用時のセットアップ
if [ "$RENDER" = "true" ]; then
    echo "Setting up unified disk structure for Render..."
    
    # /app/data/uploadsディレクトリを作成
    mkdir -p /app/data/uploads
    
    # public/uploadsをシンボリックリンクに置き換え
    if [ ! -L /app/public/uploads ]; then
        rm -rf /app/public/uploads
        ln -s /app/data/uploads /app/public/uploads
        echo "Symlinked /app/public/uploads -> /app/data/uploads"
    fi
    
    # dist/client/uploadsもシンボリックリンク
    if [ -d /app/dist/client ] && [ ! -L /app/dist/client/uploads ]; then
        rm -rf /app/dist/client/uploads
        ln -s /app/data/uploads /app/dist/client/uploads
        echo "Symlinked /app/dist/client/uploads -> /app/data/uploads"
    fi
fi

# データベースパスを環境変数から取得（デフォルト: /app/db/main.db）
DB_PATH="${DATABASE_PATH:-/app/db/main.db}"

# データベースディレクトリが存在しない場合は作成
DB_DIR=$(dirname "$DB_PATH")
mkdir -p "$DB_DIR"

# データベースが存在しない場合は初期化
if [ ! -f "$DB_PATH" ]; then
    echo "Database not found at $DB_PATH. Initializing database..."
    pnpm db:init
    echo "Database initialized successfully."
else
    echo "Database already exists at $DB_PATH. Skipping initialization."
fi

# 引数で渡されたコマンドを実行
exec "$@"
