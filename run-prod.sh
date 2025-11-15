#!/bin/bash
set -e

echo "================================================"
echo "  本番環境の Docker コンテナを起動します"
echo "================================================"
echo ""

# オプション解析
BUILD_FLAG=""
DETACH_FLAG="-d"

while [[ $# -gt 0 ]]; do
  case $1 in
    --build)
      BUILD_FLAG="--build"
      shift
      ;;
    --no-detach)
      DETACH_FLAG=""
      shift
      ;;
    --help|-h)
      echo "使用方法: ./run-prod.sh [オプション]"
      echo ""
      echo "オプション:"
      echo "  --build       イメージを再ビルドして起動"
      echo "  --no-detach   フォアグラウンドで起動（ログをリアルタイム表示）"
      echo "  --help, -h    このヘルプを表示"
      echo ""
      echo "例:"
      echo "  ./run-prod.sh              # 通常起動（バックグラウンド）"
      echo "  ./run-prod.sh --build      # 再ビルドして起動"
      echo "  ./run-prod.sh --no-detach  # フォアグラウンドで起動"
      exit 0
      ;;
    *)
      echo "不明なオプション: $1"
      echo "ヘルプを表示するには --help を使用してください"
      exit 1
      ;;
  esac
done

# Docker Composeで起動
echo "📦 本番環境を起動中..."
if [ -n "$BUILD_FLAG" ]; then
  echo "🔨 イメージを再ビルドします..."
fi

docker compose -f docker-compose.prod.yml up $DETACH_FLAG $BUILD_FLAG

if [ -n "$DETACH_FLAG" ]; then
  echo ""
  echo "✅ 本番環境が起動しました！"
  echo ""
  echo "🌐 Web UI: http://localhost:4321"
  echo ""
  echo "📋 便利なコマンド:"
  echo "  docker compose -f docker-compose.prod.yml logs -f        # ログをリアルタイム表示"
  echo "  docker compose -f docker-compose.prod.yml exec app sh    # コンテナ内でシェル起動"
  echo "  docker compose -f docker-compose.prod.yml down           # コンテナを停止"
  echo "  docker compose -f docker-compose.prod.yml restart        # コンテナを再起動"
  echo ""
fi
