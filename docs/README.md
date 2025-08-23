README.md を作成してください。以下の内容を含む：

# プロンプト共有プラットフォーム バックエンド API

## 概要

ローカル LLM 向け Format Instruction 共有サービスのバックエンド API

## 動作モード

- SaaS 版: PostgreSQL 使用、インターネット公開用
- スタンドアロン版: SQLite 使用、オフライン環境用

## クイックスタート

### 開発環境

```bash
npm install
npm run dev
```

### 本番環境（EC2）

```bash
cd /share/format-instruction-backend
./run.sh saas # SaaS 版として起動
./run.sh standalone # スタンドアロン版として起動
```

## テスト

```bash
npm run test:unit # Unit Test
npm run test:e2e # E2E Test
```

## ビルド

```bash
npm run build:all
```

## API エンドポイント

### プロンプト管理

- GET /api/prompts - プロンプト一覧取得
- GET /api/prompts/:id - プロンプト取得
- POST /api/prompts - プロンプト作成
- PUT /api/prompts/:id - プロンプト更新
- DELETE /api/prompts/:id - プロンプト削除

### ベンチマーク管理

- GET /api/benchmarks - ベンチマークデータセット一覧取得
- GET /api/benchmarks/:id - ベンチマークデータセット取得
- POST /api/benchmarks - ベンチマークデータセット作成
- DELETE /api/benchmarks/:id - ベンチマークデータセット削除

### 評価データ管理

- GET /api/evaluation - 評価データ一覧取得
- POST /api/evaluation - 評価データ作成
- DELETE /api/evaluation/:id - 評価データ削除

### エクスポート

- POST /api/export - データエクスポート（SQLite）

### インポート

- POST /api/initialize - エクスポートデータをインポート

## 設定ファイル

config/config.saas.json - SaaS 版設定  
config/config.standalone.json - スタンドアロン版設定

## ディレクトリ構成

/share/format-instruction-backend/  
├── binaries/ # 実行ファイル  
├── config/ # 設定ファイル  
├── data/ # データファイル（SQLite 等）  
└── logs/ # ログファイル

    * 本来は prompt と llm を 1 対 1 とする要件。今回は使いやすさ等を考慮し 1 対多とする形をとった（1 つのプロンプトに対して全ての llm を用いて評価する）

    * スタンドアロン版は、本来「.env, package.json, package-lock.json, バイナリファイル, config」を一つのプロジェクトでユーザーに渡す。今回はexportしたexported.dbをimportしたmode=standaloneで再現する
