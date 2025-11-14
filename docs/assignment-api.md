# Assignment API 仕様書

課題仕様準拠の画像分析APIエンドポイント

## 概要

Assignment APIは、課題の要件に準拠したシンプルな画像分析APIです。固定フォーマットのレスポンスを返し、すべてのリクエスト・レスポンスを`ai_analysis_log`テーブルに記録します。

## エンドポイント

### POST /api/assignment/upload

画像パスを受け取り、画像分析結果を返します。

#### リクエスト

**Content-Type**: `multipart/form-data`

**パラメータ**:

| パラメータ | 型     | 必須 | 説明                       |
| ---------- | ------ | ---- | -------------------------- |
| image_path | string | No   | 画像ファイルのパス（任意） |

**注意**: `image_path`が空または未指定でもリクエストは受け付けられ、エラーレスポンスが返されます。

#### レスポンス

**Content-Type**: `application/json`

##### 成功時 (HTTP 200)

```json
{
  "success": true,
  "message": "success",
  "estimated_data": {
    "class": 285,
    "confidence": 0.8683
  }
}
```

**フィールド説明**:

- `success` (boolean): 常に `true`
- `message` (string): 常に `"success"`
- `estimated_data` (object): 分析結果
  - `class` (integer): 分類クラスのインデックス（0-999）ImageNetクラスID
  - `confidence` (number): 信頼度（0.0-1.0）最大小数点以下4桁

##### エラー時 (HTTP 400/500)

```json
{
  "success": false,
  "message": "Error:E50012",
  "estimated_data": {}
}
```

**フィールド説明**:

- `success` (boolean): 常に `false`
- `message` (string): 常に `"Error:E50012"`（統一エラーコード）
- `estimated_data` (object): 空のオブジェクト

## データベーススキーマ

### ai_analysis_log テーブル

すべてのリクエスト（成功・失敗）が記録されます。

| カラム名           | 型      | NULL許可 | 説明                               |
| ------------------ | ------- | -------- | ---------------------------------- |
| id                 | INTEGER | NO       | 主キー（自動インクリメント）       |
| image_path         | TEXT    | YES      | リクエストされた画像パス           |
| success            | INTEGER | NO       | 成功: 1, 失敗: 0                   |
| message            | TEXT    | YES      | "success" または "Error:E50012"    |
| class              | INTEGER | YES      | 分類クラスID（成功時のみ）         |
| confidence         | REAL    | YES      | 信頼度（成功時のみ）               |
| request_timestamp  | TEXT    | YES      | リクエスト受信時刻（ISO 8601形式） |
| response_timestamp | TEXT    | YES      | レスポンス送信時刻（ISO 8601形式） |

**インデックス**:

- `idx_ai_log_image_path`: `image_path`
- `idx_ai_log_success`: `success`
- `idx_ai_log_request_timestamp`: `request_timestamp`

## 使用例

### curl コマンド

#### 成功例

```bash
curl -X POST \
  -F "image_path=test-images/cat.jpg" \
  http://localhost:4321/api/assignment/upload
```

**レスポンス**:

```json
{
  "success": true,
  "message": "success",
  "estimated_data": {
    "class": 285,
    "confidence": 0.8683
  }
}
```

#### エラー例（image_pathなし）

```bash
curl -X POST \
  http://localhost:4321/api/assignment/upload
```

**レスポンス**:

```json
{
  "success": false,
  "message": "Error:E50012",
  "estimated_data": {}
}
```

#### エラー例（空のimage_path）

```bash
curl -X POST \
  -F "image_path=" \
  http://localhost:4321/api/assignment/upload
```

**レスポンス**:

```json
{
  "success": false,
  "message": "Error:E50012",
  "estimated_data": {}
}
```

### JavaScript (fetch)

```javascript
// 成功例
const formData = new FormData();
formData.append('image_path', 'test-images/dog.jpg');

const response = await fetch('/api/assignment/upload', {
  method: 'POST',
  body: formData,
});

const result = await response.json();
console.log(result);
// {
//   success: true,
//   message: "success",
//   estimated_data: { class: 207, confidence: 0.9234 }
// }

// エラー例
const emptyFormData = new FormData();

const errorResponse = await fetch('/api/assignment/upload', {
  method: 'POST',
  body: emptyFormData,
});

const errorResult = await errorResponse.json();
console.log(errorResult);
// {
//   success: false,
//   message: "Error:E50012",
//   estimated_data: {}
// }
```

### Python (requests)

```python
import requests

# 成功例
files = {'image_path': 'test-images/bird.jpg'}
response = requests.post(
    'http://localhost:4321/api/assignment/upload',
    data=files
)
print(response.json())
# {
#   'success': True,
#   'message': 'success',
#   'estimated_data': {'class': 14, 'confidence': 0.8765}
# }

# エラー例
response = requests.post(
    'http://localhost:4321/api/assignment/upload',
    data={}
)
print(response.json())
# {
#   'success': False,
#   'message': 'Error:E50012',
#   'estimated_data': {}
# }
```

## 実装詳細

### 使用アナライザー

Assignment APIは**MockAnalyzer**を使用します：

- **高速**: <1ms/リクエスト
- **決定論的**: 同じ`image_path`は常に同じ結果を返す
- **軽量**: ファイルシステムアクセス不要（存在チェックなし）
- **ハッシュベース**: ファイル名のハッシュ値から結果を生成

### クラスID

返される`class`は0-999の整数で、ImageNetの1000クラスに対応します。

主なクラス例：

- 0-99: 様々な犬種
- 281-285: 猫種（tabby cat, tiger cat, Persian cat, Siamese cat, Egyptian cat）
- 400-409: 航空機種
- 500-569: 犬種
- 700-800: 動物（哺乳類、鳥類）

完全なリストは `src/lib/analyzers/imagenet-labels.json` を参照してください。

### タイムスタンプ形式

`request_timestamp`と`response_timestamp`はISO 8601形式で記録されます：

```sql
2025-11-15T03:24:49.545Z
```

処理時間は2つのタイムスタンプの差分から計算できます。

## エラーハンドリング

すべてのエラーケースで統一されたエラーレスポンスを返します：

### エラーとなるケース

1. **`image_path`パラメータなし**
   - HTTPステータス: 400
   - エラーコード: Error:E50012

2. **`image_path`が空文字列**
   - HTTPステータス: 400
   - エラーコード: Error:E50012

3. **その他の内部エラー**
   - HTTPステータス: 500
   - エラーコード: Error:E50012

### エラーログ

エラー発生時も`ai_analysis_log`テーブルに記録されます：

```sql
SELECT * FROM ai_analysis_log WHERE success = 0 ORDER BY id DESC LIMIT 5;
```

## Web UIでの利用

ImageUploadModalコンポーネントで「課題モード」タブを選択すると、このAPIが使用されます：

1. モーダルを開く
2. 「課題モード」タブを選択
3. ファイルを選択（または選択せずにエラーテスト）
4. 「登録」ボタンをクリック
5. 結果が表示される

**特徴**:

- ファイル選択なしでも送信可能（エラーレスポンスのテスト）
- MockAnalyzerによる高速レスポンス
- シンプルな結果表示（クラスID + 信頼度）

## テスト

Assignment API専用のテストスイートが用意されています：

```bash
pnpm test tests/unit/assignment-api.test.ts
```

**テストカバレッジ** (9テスト):

1. 成功レスポンスの形式検証
2. エラーレスポンス（image_pathなし）
3. エラーレスポンス（空のimage_path）
4. 信頼度の小数点精度検証
5. 成功ログのDB記録検証
6. エラーログのDB記録検証
7. MockAnalyzerの決定性検証
8. 異なるimage_pathでの結果検証
9. タイムスタンプ形式検証

すべてのテストがパスすることを確認してください。

## 仕様との差異

### オリジナル仕様（MySQL）からの適応

SQLiteを使用するため、以下の型を変更しています：

| MySQL型        | SQLite型 | 説明           |
| -------------- | -------- | -------------- |
| TINYINT(1)     | INTEGER  | 0 or 1         |
| DECIMAL(10, 4) | REAL     | 浮動小数点数   |
| DATETIME(6)    | TEXT     | ISO 8601文字列 |

機能的な差異はありません。

## トラブルシューティング

### レスポンスが遅い

Assignment APIはMockAnalyzerを使用しているため、通常1ms以内で応答します。遅延がある場合：

1. サーバーログを確認
2. データベース接続を確認
3. ネットワーク遅延を確認

### データベースエラー

```bash
# データベースを再初期化
pnpm db:init

# ai_analysis_logテーブルを確認
sqlite3 db/main.db "SELECT * FROM ai_analysis_log LIMIT 5;"
```

### 常にエラーが返る

1. リクエスト形式を確認（FormDataを使用）
2. `image_path`パラメータ名を確認（大文字小文字区別）
3. サーバーログを確認

## 参考資料

- [ImageNet Classes](http://image-net.org/challenges/LSVRC/2012/browse-synsets)
- [OpenAPI仕様](./openapi.yaml) - Extended API仕様
- [MockAnalyzer実装](../src/lib/analyzers/mock-analyzer.ts)
- [Assignment API実装](../src/pages/api/assignment/upload.ts)
- [テストコード](../tests/unit/assignment-api.test.ts)
