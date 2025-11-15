#!/bin/bash
# Docker コンテナ内でCLIコマンドを実行するためのヘルパースクリプト

# 使用方法: ./docker-cli.sh register --image test-images/cat.jpg --analyzer mobilenet

docker compose exec app pnpm cli "$@"
