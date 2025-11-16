# Render.com デプロイガイド

このガイドでは、画像分析アプリケーションをRender.comにデプロイする手順を説明します。

## デプロイURL

デプロイ後、以下のURLでアクセスできます：

- **本番環境**: <https://[デモURL削除]>

## 前提条件

- [Render.com](https://render.com/) アカウント
- GitHubリポジトリ（このプロジェクト）

## デプロイ方法

### 方法1: render.yaml を使用した自動デプロイ（推奨）

1. **Renderダッシュボードにアクセス**
   - <https://dashboard.render.com> にログイン

2. **新しいBlueprint作成**
   - 「New」→「Blueprint」を選択
   - GitHubリポジトリを接続
   - `render.yaml` が自動検出される

3. **デプロイ開始**
   - 「Apply」をクリック
   - 初回ビルドには10-15分程度かかります

4. **環境変数の確認**（自動設定済み）
   - `NODE_ENV=production`
   - `DATABASE_PATH=/app/db/main.db`
   - `ANALYZER_TYPE=mobilenet`

### 方法2: 手動セットアップ

1. **Renderダッシュボードで新しいWeb Serviceを作成**
   - 「New」→「Web Service」を選択
   - GitHubリポジトリを選択

2. **設定を入力**
   - **Name**: `image-classifier-imagenet`
   - **Region**: `Oregon (US West)`
   - **Branch**: `main` または `develop`
   - **Environment**: `Docker`
   - **Dockerfile Path**: `./Dockerfile.render`

3. **プランを選択**
   - **Free Tier**: 無料プラン（スリープあり）
   - **Starter**: $9/月（常時稼働）

4. **環境変数を設定**

   ```env
   NODE_ENV=production
   DATABASE_PATH=/app/db/main.db
   ANALYZER_TYPE=mobilenet
   ```

5. **ディスクストレージを追加**（Starter以上のプランのみ）

   > **重要**: Free Tierではディスクストレージが利用できません。データベースは再デプロイ時にリセットされます。
   > 永続化が必要な場合は、Starter以上（$9/月）にアップグレードしてください。
   - 「Add Disk」をクリック
   - **Name**: `image-classifier-data`
   - **Mount Path**: `/app/db`
   - **Size**: 1GB

6. **デプロイ開始**
   - 「Create Web Service」をクリック

## デプロイ後の設定

### Basic認証の設定（推奨）

本番環境へのアクセスを制限するため、Basic認証を有効化できます。

1. **Renderダッシュボード**で該当サービスを選択

2. **環境変数を追加**
   - 「Environment」タブを選択
   - 以下の環境変数を追加：

   ```bash
   BASIC_AUTH_ENABLED=true
   BASIC_AUTH_USER=your_username
   BASIC_AUTH_PASSWORD=your_secure_password
   ```

3. **サービスを再デプロイ**
   - 「Manual Deploy」→「Deploy latest commit」

4. **動作確認**
   - ブラウザでアクセス
   - ユーザー名/パスワードの入力を求められる
   - 正しい認証情報で入力すると、アプリケーションにアクセスできる

> **セキュリティのヒント:**
>
> - パスワードは強固なものを使用（12文字以上、英数字記号を含む）
> - 認証情報は安全に管理し、Gitリポジトリにコミットしない
> - 定期的にパスワードを変更する
>   **Note:** Basic認証を無効化したい場合は、`BASIC_AUTH_ENABLED=false` に設定するか、環境変数を削除してください。

### カスタムドメインの設定（オプション）

デフォルトでは `[デモURL削除]` が割り当てられますが、カスタムドメインも設定できます：

1. **Renderダッシュボード**で該当サービスを選択
2. 「Settings」→「Custom Domains」
3. 「Add Custom Domain」でドメインを追加
4. DNSレコードを設定（指示に従う）

### 永続ストレージの確認

データベースとアップロード画像は `/app/db` ディスクに保存されます：

- データベース: `/app/db/main.db`
- 画像: `/app/public/uploads` と `/app/dist/client/uploads`

**注意**: ディスクストレージは別途設定が必要です。設定しない場合、再デプロイ時にデータが失われます。

## トラブルシューティング

### ビルドが失敗する

**原因**: メモリ不足やタイムアウト

**解決策**:

- Free Tierの場合、ビルド時間制限（15分）に注意
- 必要に応じて Starter プラン（$9/月）にアップグレード

### アプリケーションが起動しない

**原因**: PORT環境変数の設定ミス

**解決策**:

1. Renderログを確認: `Dashboard > Logs`
2. `Dockerfile.render` のPORT設定を確認
3. `astro.config.mjs` のport設定を確認

### データベースが初期化されない

**原因**: Free Tierではディスクストレージが利用できない

**解決策**:

1. **Free Tierの場合**:
   - データベースは自動初期化されますが、再デプロイ時にリセットされます
   - テスト用途としてご利用ください
   - ログで「Database initialized successfully」を確認

2. **Starter以上の場合**:
   - 「Settings」→「Disks」でディスクストレージを追加
   - ディスクが `/app/db` にマウントされているか確認
   - 再デプロイ後、データが永続化されることを確認

### 画像アップロードが動作しない

**原因**: Free Tierでは再デプロイ時にアップロード画像がリセットされる

**解決策**:

1. **Free Tierの場合**:
   - 画像アップロードは動作しますが、再デプロイ時に消失します
   - デモ用途としてご利用ください

2. **Starter以上の場合**:
   - 「Settings」→「Disks」で uploads 用のディスクを追加
   - **Mount Path**: `/app/public/uploads` と `/app/dist/client/uploads`
   - これによりアップロード画像が永続化されます

### Free Tierのスリープ対策

Free Tierは非アクティブ時にスリープします（15分）。以下の方法で緩和できます：

1. **UptimeRobot** などの監視サービスで定期アクセス
2. **Starter プラン**（$9/月）にアップグレード

## パフォーマンス最適化

### 推奨設定

1. **アナライザー選択**

   プランに応じて適切なモデルを選択してください：

   | プラン   | RAM   | 推奨モデル                             | 理由                       |
   | -------- | ----- | -------------------------------------- | -------------------------- |
   | Free     | 512MB | `mock`, `squeezenet-onnx`              | 軽量モデルのみ動作         |
   | Starter  | 512MB | `squeezenet-onnx`, `mobilenet-v2-onnx` | ワーカースレッドで安定動作 |
   | Standard | 2GB   | `mobilenet`, `inception-v3`            | 中規模モデルまで対応       |
   | Pro+     | 4GB+  | `resnet50-onnx`                        | 全モデル安定動作           |

   環境変数でデフォルトモデルを設定：

   ```bash
   ANALYZER_TYPE=squeezenet-onnx
   ```

2. **メモリ管理**

   **ワーカースレッドによる自動メモリ解放**

   本アプリケーションは、画像分析時にワーカースレッドを使用してC++メモリを確実に解放します：
   - ✅ 分析完了後、ワーカープロセスを即座に終了
   - ✅ OSがC++メモリを強制回収
   - ✅ Node.jsのGCでは解放できないONNX Runtime/TensorFlow.jsのメモリも解放

   ガベージコレクションの手動実行も有効化されています：

   ```bash
   NODE_OPTIONS=--expose-gc
   ```

3. **キャッシュ設定**
   - ONNXモデルは初回ダウンロード後キャッシュされます
   - `/app/models` ディレクトリにモデルが保存されます

### ResNet-50使用時の注意

ResNet-50は高精度ですが、メモリ使用量が大きいため：

- **Standard（2GB）**: 不安定（メモリ不足で失敗する可能性あり）
- **Pro（4GB）以上**: 推奨

Starter/Standardプランでは、軽量モデル（`squeezenet-onnx`, `mobilenet-v2-onnx`）の使用を強く推奨します。

## デプロイ後の確認

1. **ヘルスチェック**

   ```bash
   curl https://[デモURL削除]/
   ```

2. **API動作確認**

   ```bash
   curl https://[デモURL削除]/api/analyzers
   ```

3. **画像アップロードテスト**
   - Web UIで画像をアップロード
   - 分析結果が正しく表示されるか確認

## コスト見積もり

### Free Tier

- **月額**: $0
- **制限**:
  - 750時間/月まで無料
  - 15分間非アクティブでスリープ
  - ディスク: 1GB無料
  - 共有CPU/RAM

### Starter ($9/月)

- **月額**: $9
- **利点**:
  - 常時稼働
  - スリープなし
  - 専用リソース
  - 自動スケーリング

## 参考リンク

- [Render Documentation](https://render.com/docs)
- [Deploy Docker on Render](https://render.com/docs/deploy-docker)
- [Blueprint Specification](https://render.com/docs/blueprint-spec)
- [Environment Variables](https://render.com/docs/environment-variables)

## サポート

問題が発生した場合：

1. Renderのログを確認
2. GitHubのIssuesに報告
3. Renderのコミュニティフォーラムで質問
