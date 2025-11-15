#!/bin/sh
set -e

# データベースが存在しない場合は初期化
if [ ! -f "/app/db/analysis.db" ]; then
    echo "Initializing database..."
    pnpm db:init
fi

# 引数で渡されたコマンドを実行
exec "$@"
