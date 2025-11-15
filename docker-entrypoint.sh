#!/bin/sh
set -e

# データベースパスを環境変数から取得（デフォルト: /app/db/main.db）
DB_PATH="${DATABASE_PATH:-/app/db/main.db}"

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
