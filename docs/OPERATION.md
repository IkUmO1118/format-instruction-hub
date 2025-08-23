# プロジェクトディレクトリ

## export

**Saas** モードを起動

```bash
npm run dev:saas
```

postgres データベースを SQLite にコピーし、root ディレクトリに export

```bash
curl -X POST http://localhost:3000/api/export -o exported.db
sqlite3 export.db
```

sqlite> select \* from users;  
 1 |admin_user | admin  
 2 |test_user | user  
 3 |Standalone | admin

## initialize

Standalone モードを起動し、SQLite を初期化

```bash
npm run clean
npm run dev:standalone
sqlite3 data/standalone.db
```

sqlite> select \* from users;  
1 | Standalone | admin

## import

saas 版で export したデータを SQLite に import

```bash
curl -X POST http://localhost:3000/api/initialize -F "database=@exported.db"
sqlite3 export.db
```

sqlite> select \* from users;  
 1 |admin_user | admin  
 2 |test_user | user  
 3 |Standalone | admin

## バイナリビルド実行

バイナリビルドを実行（用意した binaries ディレクトリ配下に バイナリ化を配置）

```bash
npm run build:all
```

# バイナリディレクトリ

テスト用ディレクトリ作成

プロジェクトディレクトリ外に作成する

```bash
mkdir -p format-instruction-backend
cd format-instruction-backend
```

必要なディレクトリ構造作成

```
format-instruction-backend
|- config
|    - config.saas.json
|    - config.standalone.json
|- format-instruction-api-linux
|- .env
```

実行権限付与

```bash
chmod +x format-instruction-api-linux
```

sqlite3 のインストール

```bash
npm install sqlite3 --save
```

## Saas 用のデータベース作成

開発用以外の postgres データベースを作成する`prompt_sharing_test`

## SaaS モードの起動

.env : `APP_MODE=saas`

```bash
./format-instruction-api-linux
```

postgres データベースにスキーマを追加

```bash
NODE_ENV=development
./format-instruction-api-linux
```

## Standalone モードの起動

.env : `APP_MODE=standaloe`

```bash
./format-instruction-api-linux
```
