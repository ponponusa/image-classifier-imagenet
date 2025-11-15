#!/bin/bash
set -e

# デフォルト値
TARGET="dev"
REMOVE_VOLUMES=false

# 使用方法を表示
show_help() {
  cat << EOF
Docker環境のクリーンアップスクリプト

使用方法: ./docker-cleanup.sh [オプション]

オプション:
  --target <env>    クリーンアップ対象 (dev | prod | both)
                    デフォルト: dev
  --volumes, -v     ボリュームも削除する
  --help, -h        このヘルプを表示

例:
  ./docker-cleanup.sh                    # 開発環境のみクリーンアップ
  ./docker-cleanup.sh --target prod      # 本番環境のみクリーンアップ
  ./docker-cleanup.sh --target both      # 両方クリーンアップ
  ./docker-cleanup.sh --target dev -v    # 開発環境をボリューム含めて削除

EOF
}

# オプション解析
while [[ $# -gt 0 ]]; do
  case $1 in
    --target)
      TARGET="$2"
      shift 2
      ;;
    --volumes|-v)
      REMOVE_VOLUMES=true
      shift
      ;;
    --help|-h)
      show_help
      exit 0
      ;;
    *)
      echo "❌ 不明なオプション: $1"
      show_help
      exit 1
      ;;
  esac
done

# ターゲットの検証
if [[ ! "$TARGET" =~ ^(dev|prod|both)$ ]]; then
  echo "❌ 無効なターゲット: $TARGET"
  echo "   有効な値: dev, prod, both"
  exit 1
fi

# クリーンアップ対象を表示
echo "================================================"
echo "  Docker 環境クリーンアップ"
echo "================================================"
echo ""
echo "🎯 対象: $TARGET"
if [ "$REMOVE_VOLUMES" = true ]; then
  echo "📦 ボリューム削除: はい"
else
  echo "📦 ボリューム削除: いいえ"
fi
echo ""

# 確認
read -p "この操作を続けますか？ (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ キャンセルしました"
  exit 0
fi

echo ""

# クリーンアップ関数
cleanup_env() {
  local env=$1
  local compose_file=""
  local container_name=""
  local image_name=""
  
  if [ "$env" = "dev" ]; then
    compose_file="docker-compose.yml"
    container_name="image-classifier-imagenet-dev"
    image_name="image-classifier-imagenet-dev"
  else
    compose_file="docker-compose.prod.yml"
    container_name="image-classifier-imagenet-prod"
    image_name="image-classifier-imagenet-prod"
  fi
  
  echo "🧹 ${env} 環境をクリーンアップ中..."
  
  # Docker Composeでコンテナとネットワークを停止・削除
  if [ "$REMOVE_VOLUMES" = true ]; then
    docker compose -f "$compose_file" down -v 2>/dev/null || true
  else
    docker compose -f "$compose_file" down 2>/dev/null || true
  fi
  
  # コンテナを強制削除（念のため）
  if docker ps -a --format '{{.Names}}' | grep -q "^${container_name}$"; then
    echo "  📦 コンテナを削除: $container_name"
    docker rm -f "$container_name" 2>/dev/null || true
  fi
  
  # イメージを削除
  if docker images --format '{{.Repository}}:{{.Tag}}' | grep -q "^${image_name}:"; then
    echo "  🖼️  イメージを削除: $image_name"
    docker rmi -f "${image_name}:latest" 2>/dev/null || true
  fi
  
  echo "  ✅ ${env} 環境のクリーンアップ完了"
  echo ""
}

# クリーンアップ実行
if [ "$TARGET" = "both" ]; then
  cleanup_env "dev"
  cleanup_env "prod"
elif [ "$TARGET" = "dev" ]; then
  cleanup_env "dev"
else
  cleanup_env "prod"
fi

# ダングリングイメージとボリュームをクリーンアップ
echo "🧹 未使用リソースをクリーンアップ中..."
docker system prune -f > /dev/null 2>&1 || true

if [ "$REMOVE_VOLUMES" = true ]; then
  docker volume prune -f > /dev/null 2>&1 || true
fi

echo ""
echo "✅ クリーンアップが完了しました！"
echo ""

# 残りのリソースを表示
echo "📊 残りのDockerリソース:"
echo ""
echo "コンテナ:"
docker ps -a --filter "name=image-classifier-imagenet" --format "table {{.Names}}\t{{.Status}}\t{{.Image}}" || echo "  なし"
echo ""
echo "イメージ:"
docker images --filter "reference=image-classifier-imagenet-*" --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" || echo "  なし"
echo ""
