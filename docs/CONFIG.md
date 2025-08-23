# CONFIG.md

## 起動モード設定

### SaaS モード／スタンドアロンモード切替

アプリケーションは 2 つのモードで動作：

- **SaaS 版**: PostgreSQL 使用、マルチテナント対応
- **スタンドアロ版版**: SQLite 使用、単一ユーザー環境

### プロジェクト構成

```
format-instruction-backend/
├── config/
│   ├── config.saas.json
│   └── config.standalone.json
├── format-instruction-api-linux    # バイナリファイル
└── .env                            # 環境設定
```

### 環境変数設定

`.env`ファイル例：

```bash
# アプリケーションモード
APP_MODE=saas
NODE_ENV=production

# 開発環境
NODE_ENV=development

# PostgreSQL接続 (SaaSモード)
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=your_username
DB_PASSWORD=your_password
DB_DATABASE=format_instruction_hub_db

# サーバーポート
PORT=3000
```

### 設定ファイル例

#### config/config.saas.json

```json
{
  "mode": "saas",
  "database": {
    "type": "postgres",
    "host": "localhost",
    "port": 5432,
    "database": "format_instruction_hub_db"
  }
}
```

#### config/config.standalone.json

```json
{
  "mode": "standalone",
  "database": {
    "type": "sqlite",
    "database": "data/standalone.db"
  }
}
```

## DB 接続設定

### PostgreSQL (SaaS モード)

1. データベース作成

```bash
create database {DB_DATABASE}
```

2. 接続確認

```bash
psql -U {DB_USERNAME} -d {DB_DATABASE}
```

### SQLite (スタンドアロンモード)

1. データベース初期化

```bash
# .env でAPP_MODE=standalone設定後
./format-instruction-api-linux
```

2. 確認

```bash
sqlite3 data/standalone.db
```

## 起動

### EC2 環境での起動

#### SaaS モード起動

```bash
# .env でAPP_MODE=saas設定後
./format-instruction-api-linux
```

#### スタンドアロンモード起動

```bash
# .env でAPP_MODE=standalone設定後
./format-instruction-api-linux
```
