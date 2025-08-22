# プロジェクトディレクトリ

## export

**Saas** モードを起動

```bash
npm run dev:saas
```

postgres データベースを SQLite にコピーし、root ディレクトリに export

```bash
curl -X POST http://localhost:3000/api/export -o export.db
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
curl -X POST http://localhost:3000/api/initialize -F "database=@export.db"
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
mkdir -p test-binary
cd test-binary
```

必要なディレクトリ構造作成

```bash
mkdir -p config data logs
cp ../config/config.\*.json config/
cp ../format-instruction-hub/.env .
```

プロジェクトディレクトリの**バイナリ**をコピー

```bash
cp ../binaries/format-instruction-api-linux .
```

実行権限付与

```bash
chmod +x format-instruction-api-linux
```

## Saas 用のデータベース作成

開発用以外の postgres データベースを作成する`prompt_sharing_test`

## Standalone 用のデータベースをコピー

```bash
cp ../data/standalone.db ./data/
```

バイナリディレクトリに sqlite3 をインストール

```bash
npm install sqlite3 --save
```

## SaaS モードの起動

.env : `APP_MODE=saas`

```bash
./format-instruction-api-linux
```

テーブルにスキーマが追加される

## Standalone モードの起動

.env : `APP_MODE=standaloe`

```bash
./format-instruction-api-linux
```
