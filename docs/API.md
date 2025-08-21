# API 仕様書

## 基本仕様

- Base URL: http://localhost:3000/api (SaaS) / http://localhost:3001/api (Standalone)
- Content-Type: application/json
- 認証: なし（プロトタイプ版）

## エンドポイント一覧

| URI                   | メソッド | 概要                             |
| --------------------- | -------- | -------------------------------- |
| `/api/prompts`        | GET      | プロンプト一覧取得               |
| `/api/prompts/:id`    | GET      | プロンプト取得                   |
| `/api/prompts`        | POST     | プロンプト作成                   |
| `/api/prompts/:id`    | PUT      | プロンプト更新                   |
| `/api/prompts/:id`    | DELETE   | プロンプト削除                   |
| `/api/benchmarks`     | GET      | ベンチマークデータセット一覧取得 |
| `/api/benchmarks/:id` | GET      | ベンチマークデータセット取得     |
| `/api/benchmarks`     | POST     | ベンチマークデータセット作成     |
| `/api/benchmarks/:id` | DELETE   | ベンチマークデータセット削除     |
| `/api/evaluation`     | GET      | 評価データ一覧取得               |
| `/api/evaluation`     | POST     | 評価データ作成                   |
| `/api/evaluation/:id` | DELETE   | 評価データ削除                   |
| `/api/export`         | POST     | Bulk Export                      |
| `/api/initialize`     | POST     | ベンチマークデータインポート     |

## 詳細仕様

### 入出力 JSON スキーマ

#### プロンプト（Prompt）

```json
{
  "type": "object",
  "properties": {
    "id": { "type": "number" },
    "title": { "type": "string", "maxLength": 255 },
    "formatInstruction": { "type": "string" },
    "createdById": { "type": "number" },
    "benchmarkDatasetId": { "type": "number" },
    "organizationId": { "type": "number" },
    "created_at": { "type": "string", "format": "date-time" },
    "updated_at": { "type": "string", "format": "date-time" }
  },
  "required": [
    "title",
    "formatInstruction",
    "createdById",
    "benchmarkDatasetId"
  ]
}
```

#### ベンチマークデータセット（Benchmark Dataset）

```json
{
  "type": "object",
  "properties": {
    "id": { "type": "number" },
    "input_text": { "type": "string" },
    "expected_schema": { "type": "string" },
    "createdById": { "type": "number" },
    "organizationId": { "type": "number" },
    "created_at": { "type": "string", "format": "date-time" },
    "updated_at": { "type": "string", "format": "date-time" }
  },
  "required": ["input_text", "expected_schema", "createdById"]
}
```

#### 評価データ（Evaluation）

```json
{
  "type": "object",
  "properties": {
    "id": { "type": "number" },
    "modelId": { "type": "number" },
    "promptId": { "type": "number" },
    "f1_score": { "type": "number", "minimum": 0, "maximum": 1 },
    "organizationId": { "type": "number" },
    "evaluated_at": { "type": "string", "format": "date-time" }
  },
  "required": ["modelId", "promptId"]
}
```

### バリデーション条件

- `title`: 必須、1 文字以上 255 文字以下
- `format_instruction`: 必須、空文字不可
- `input_text`: ${formatInstruction}必須
- `f1_score`: 0.0〜1.0 の範囲
- `page`: 1 以上の整数
- `limit`: 1〜100 の範囲

### ページング・フィルタリング・ソートの仕様

#### ページング

- `page`: ページ番号 (default: 1)
- `limit`: 件数 (default: 10, max: 100)

#### フィルタリング

- `modelId`: LLM モデル ID でフィルタ (default: 1)

#### ソート

- `sort_by`: `f1_score` | `created_at` (default: created_at)
- `order`: `ASC` | `DESC` (default: DESC)

## 例（リクエスト／レスポンス例）

### プロンプト一覧取得

**リクエスト:**

```
GET /api/prompts?page=1&limit=20&modelId=1&sort_by=f1_score&order=DESC
```

**レスポンス:**

```json
{
  "data": [
    {
      "id": 1,
      "title": "JSON 出力用プロンプト",
      "format_instruction": "以下の JSON スキーマで出力してください: {'title': 'string','director': 'string','year': 'number','genre': 'string'}",
      "createdById": 2,
      "benchmarkDatasetId": 1,
      "organizationId": 1,
      "created_at": "2024-01-01T10:00:00Z",
      "updated_at": "2024-01-01T10:00:00Z"
    },
    ...
  ],
  "total": 100,
  "page": 1,
  "limit": 20
}
```

### プロンプト作成

**リクエスト:**

```json
{
  "title": "JSON 出力用プロンプト",
  "format_instruction": "以下の JSON スキーマで出力してください: {'title': 'string','director': 'string','year': 'number','genre': 'string'}",
  "createdById": 1,
  "benchmarkDatasetId": 1
}
```

**レスポンス:**

```json
{
  "id": 2,
  "title": "JSON 出力用プロンプト",
  "format_instruction": "以下の JSON スキーマで出力してください: {'title': 'string','director': 'string','year': 'number','genre': 'string'}",
  "f1_score": null,
  "createdById": 1,
  "benchmarkDatasetId": 1,
  "organizationId": 1,
  "created_at": "2024-01-02T10:00:00Z",
  "updated_at": "2024-01-02T10:00:00Z"
}
```

### ベンチマークデータセット取得

**リクエスト:**

```
GET /api/benchmarks/1
```

**レスポンス:**

```json
{
  "id": 1,
  "input_text": "以下の映画情報を整理し、指定されたJSONスキーマで出力してください。映画: 「シン・ゴジラ」は2016年に公開された庵野秀明総監督の特撮映画です。 主人公は矢口蘭堂。 声優ではなく俳優は長谷川博己。 興行収入は約82.5億円で、邦画実写としては高水準の成績です。${formatInstruction}",
  "expected_schema": "{\"type\":\"object\",\"properties\":{\"address\":{\"type\":\"string\"}}}",
  "createdById": 1,
  "organizationId": 1,
  "created_at": "2024-01-01T09:00:00Z",
  "updated_at": "2024-01-01T09:00:00Z"
}
```

### 評価データ作成

**リクエスト:**

```json
{
  "modelId": 1,
  "promptId": 2
}
```

**レスポンス:**

```json
{
  "id": 3,
  "modelId": 1,
  "promptId": 2,
  "f1_score": 0.78,
  "organizationId": 1,
  "created_at": "2024-01-02T11:00:00Z"
}
```

## Bulk Export API

### 出力形式（SQLite ファイル構造）

Export API は以下のテーブル構造を持つ SQLite ファイルを出力します：

```sql
-- プロンプトテーブル
CREATE TABLE prompts (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    format_instruction TEXT NOT NULL,
    createdById INTEGER,
    created_at TEXT,
    updated_at TEXT
    benchmarkDatasetId INTEGER,
);

-- ベンチマークデータセットテーブル
CREATE TABLE benchmark_datasets (
    id INTEGER PRIMARY KEY,
    input_text TEXT NOT NULL,
    expected_schema TEXT NOT NULL,
    createdById INTEGER,
    created_at TEXT,
    updated_at TEXT
);

-- 評価データテーブル
CREATE TABLE evaluations (
    id INTEGER PRIMARY KEY,
    f1_score REAL,
    is_latest BOOLEAN,
    evaluated_at TEXT,
    modelId INTEGER NOT NULL,
    promptId INTEGER NOT NULL,
);

-- ユーザーテーブル（機密情報除外オプション適用時は除外）
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT,
    role TEXT,
);

-- 設定テーブル
CREATE TABLE configs (
    id INTEGER PRIMARY KEY,
    mode TEXT NOT NULL,
    settings_json TEXT NOT NULL,
    created_at TEXT
)

-- LLMモデル
CREATE TABLE llm_models (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    description TEXT,
    created_at TEXT,
    updated_at TEXT,
)
```

### オプション（機密情報 omit）

以下の情報が除外されます：

- ユーザーテーブル(username, role)
- 組織固有の識別情報

**レスポンス:**

```
Content-Type: application/octet-stream
Content-Disposition: attachment;
filename="export_20240102_100000.sqlite"
Body: バイナリデータ（SQLite）
```

## ベンチマークデータインポート API

### プレースホルダー仕様（${formatInstruction}の扱い）

ベンチマークデータインポート時、`${formatInstruction}` プレースホルダーが以下のように処理されます：

#### プレースホルダー展開ルール

1. **input_text** 内の `${formatInstruction}` は、対応する `formatInstruction` の内容で置換されます
2. 置換対象がない場合、プレースホルダーはエラーとなります

#### インポート例

**リクエスト:**

```
POST /api/initialize
Content-Type: multipart/form-data

--boundary
Content-Disposition: form-data;
name="database";
filename="export.db"
Content-Type: application/octet-stream

[Binary SQLite file data]
--boundary--
```

**レスポンス:**

```json
{ "message": "Database initialized successfully" }
```

## エラーレスポンス

```json
{
  "error": "No file uploaded",
  "status": 400
}
```
