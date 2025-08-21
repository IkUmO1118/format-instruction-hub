# ER-SCHEMA.md

## ER 図

### SaaS 版 エンティティ関係図

```mermaid
erDiagram
    organizations ||--o{ users : "has"
    users ||--o{ prompts : "creates"
    users ||--o{ benchmark_datasets : "creates"
    users ||--o{ exports : "creates"

    benchmark_datasets ||--o{ prompts : "belongs_to"
    benchmark_datasets }o--|| organizations : "belongs_to"

    prompts ||--o{ evaluations : "has"
    llm_models ||--o{ evaluations : "used_in"

    organizations {
        int id PK
        varchar name
        text description
        timestamp created_at
        timestamp updated_at
    }

    users {
        int id PK
        varchar username
        varchar email UK
        varchar role "CHECK: admin|user"
        int organization_id FK
        timestamp created_at
        timestamp updated_at
    }

    prompts {
        int id PK
        varchar title
        text format_instruction
        int created_by FK
        int benchmark_dataset_id FK
        timestamp created_at
        timestamp updated_at
    }

    llm_models {
        int id PK
        varchar name
        varchar version
        text description
        timestamp created_at
        timestamp updated_at
    }

    benchmark_datasets {
        int id PK
        text input_text
        json expected_schema
        int created_by FK
        int organization_id FK
        timestamp created_at
        timestamp updated_at
    }

    evaluations {
        int id PK
        float f1_score
        boolean is_latest
        int model_id FK
        int prompt_id FK
        timestamp evaluated_at
    }

    exports {
        int id PK
        text file_path
        varchar format "CHECK: SQLite|dump"
        int created_by FK
        timestamp created_at
    }
```

### スタンドアロン版 エンティティ関係図

```mermaid
erDiagram
    users ||--o{ prompts : "creates"
    users ||--o{ benchmark_datasets : "creates"

    benchmark_datasets ||--o{ prompts : "belongs_to"

    prompts ||--o{ evaluations : "has"
    llm_models ||--o{ evaluations : "used_in"

    users {
        int id PK
        varchar username
        varchar role "CHECK: admin|user"
    }

    prompts {
        int id PK
        varchar title
        text format_instruction
        int created_by FK
        int benchmark_dataset_id FK
        timestamp created_at
        timestamp updated_at
    }

    llm_models {
        int id PK
        varchar name
        varchar version
        text description
        timestamp created_at
        timestamp updated_at
    }

    benchmark_datasets {
        int id PK
        text input_text
        json expected_schema
        int created_by FK
        timestamp created_at
        timestamp updated_at
    }

    evaluations {
        int id PK
        float f1_score
        boolean is_latest
        int model_id FK
        int prompt_id FK
        timestamp evaluated_at
    }
```

## テーブル定義書

### PostgreSQL / SQLite テーブル定義

#### organizations（SaaS のみ）

| カラム名    | データ型                   | 制約                   | インデックス | 説明     |
| ----------- | -------------------------- | ---------------------- | ------------ | -------- |
| id          | SERIAL/INTEGER PRIMARY KEY | NOT NULL               | PRIMARY KEY  | 組織 ID  |
| name        | VARCHAR(255)               | NOT NULL               | INDEX        | 組織名   |
| description | TEXT                       | NULL                   | -            | 組織説明 |
| created_at  | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -            | 作成日時 |
| updated_at  | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -            | 更新日時 |

#### users

| カラム名        | データ型                   | 制約                              | インデックス      | 説明           |
| --------------- | -------------------------- | --------------------------------- | ----------------- | -------------- |
| id              | SERIAL/INTEGER PRIMARY KEY | NOT NULL                          | PRIMARY KEY       | ユーザ ID      |
| username        | VARCHAR(255)               | NOT NULL                          | INDEX             | ユーザ名       |
| email           | VARCHAR(255)               | UNIQUE, NOT NULL (SaaS のみ)      | UNIQUE INDEX      | メールアドレス |
| role            | VARCHAR(50)                | NOT NULL, CHECK ('admin', 'user') | INDEX             | ユーザ権限     |
| organization_id | INTEGER                    | NULL (SaaS のみ)                  | FOREIGN KEY INDEX | 組織 ID        |
| created_at      | TIMESTAMP                  | NOT NULL DEFAULT NOW()            | -                 | 作成日時       |
| updated_at      | TIMESTAMP                  | NOT NULL DEFAULT NOW()            | -                 | 更新日時       |

#### prompts（Format Instructions）

| カラム名             | データ型                   | 制約                   | インデックス      | 説明                        |
| -------------------- | -------------------------- | ---------------------- | ----------------- | --------------------------- |
| id                   | SERIAL/INTEGER PRIMARY KEY | NOT NULL               | PRIMARY KEY       | プロンプト ID               |
| title                | VARCHAR(255)               | NOT NULL               | INDEX             | プロンプトタイトル          |
| format_instruction   | TEXT                       | NOT NULL               | -                 | フォーマット指示文          |
| created_by           | INTEGER                    | NOT NULL               | FOREIGN KEY INDEX | 作成者 ID                   |
| benchmark_dataset_id | INTEGER                    | NOT NULL               | FOREIGN KEY INDEX | ベンチマークデータセット ID |
| created_at           | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -                 | 作成日時                    |
| updated_at           | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -                 | 更新日時                    |

#### llm_models

| カラム名    | データ型                   | 制約                   | インデックス | 説明          |
| ----------- | -------------------------- | ---------------------- | ------------ | ------------- |
| id          | SERIAL/INTEGER PRIMARY KEY | NOT NULL               | PRIMARY KEY  | LLM モデル ID |
| name        | VARCHAR(255)               | NOT NULL               | INDEX        | モデル名      |
| version     | VARCHAR(50)                | NULL                   | -            | バージョン    |
| description | TEXT                       | NULL                   | -            | モデル説明    |
| created_at  | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -            | 作成日時      |
| updated_at  | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -            | 更新日時      |

#### benchmark_datasets

| カラム名        | データ型                   | 制約                   | インデックス      | 説明                  |
| --------------- | -------------------------- | ---------------------- | ----------------- | --------------------- |
| id              | SERIAL/INTEGER PRIMARY KEY | NOT NULL               | PRIMARY KEY       | ベンチマークデータ ID |
| input_text      | TEXT                       | NOT NULL               | -                 | 入力テキスト          |
| expected_schema | JSON/TEXT                  | NOT NULL               | -                 | 期待スキーマ          |
| created_by      | INTEGER                    | NOT NULL               | FOREIGN KEY INDEX | 作成者 ID             |
| organization_id | INTEGER                    | NULL (SaaS のみ)       | FOREIGN KEY INDEX | 組織 ID               |
| created_at      | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -                 | 作成日時              |
| updated_at      | TIMESTAMP                  | NOT NULL DEFAULT NOW() | -                 | 更新日時              |

#### evaluations

| カラム名     | データ型                   | 制約                   | インデックス      | 説明          |
| ------------ | -------------------------- | ---------------------- | ----------------- | ------------- |
| id           | SERIAL/INTEGER PRIMARY KEY | NOT NULL               | PRIMARY KEY       | 評価 ID       |
| f1_score     | REAL/FLOAT                 | NOT NULL               | INDEX             | F1 スコア     |
| is_latest    | BOOLEAN                    | NOT NULL DEFAULT true  | INDEX             | 最新フラグ    |
| model_id     | INTEGER                    | NOT NULL               | FOREIGN KEY INDEX | LLM モデル ID |
| prompt_id    | INTEGER                    | NOT NULL               | FOREIGN KEY INDEX | プロンプト ID |
| evaluated_at | TIMESTAMP                  | NOT NULL DEFAULT NOW() | INDEX             | 評価日時      |

#### exports（SaaS のみ）

| カラム名   | データ型                   | 制約                               | インデックス      | 説明             |
| ---------- | -------------------------- | ---------------------------------- | ----------------- | ---------------- |
| id         | SERIAL/INTEGER PRIMARY KEY | NOT NULL                           | PRIMARY KEY       | エクスポート ID  |
| file_path  | TEXT                       | NOT NULL                           | -                 | ファイルパス     |
| format     | VARCHAR(50)                | NOT NULL, CHECK ('SQLite', 'dump') | INDEX             | エクスポート形式 |
| created_by | INTEGER                    | NOT NULL                           | FOREIGN KEY INDEX | 作成者 ID        |
| created_at | TIMESTAMP                  | NOT NULL DEFAULT NOW()             | INDEX             | 作成日時         |

### 複合インデックス

#### prompts

- `idx_prompts_user_dataset` (created_by, benchmark_dataset_id)
- `idx_prompts_created_at` (created_at DESC)

#### evaluations

- `idx_evaluations_prompt_latest` (prompt_id, is_latest)
- `idx_evaluations_model_score` (model_id, f1_score DESC)

#### benchmark_datasets（SaaS のみ）

- `idx_benchmark_org_user` (organization_id, created_by)

## SaaS → スタンドアロン変換マッピング表

| SaaS テーブル      | スタンドアロンテーブル | 変換ルール   | 削除/変更カラム        |
| ------------------ | ---------------------- | ------------ | ---------------------- |
| organizations      | -                      | テーブル削除 | 全カラム削除           |
| users              | users                  | 組織情報削除 | email, organization_id |
| prompts            | prompts                | そのまま移行 | -                      |
| llm_models         | llm_models             | そのまま移行 | -                      |
| benchmark_datasets | benchmark_datasets     | 組織情報削除 | organization_id        |
| evaluations        | evaluations            | そのまま移行 | -                      |
| exports            | -                      | テーブル削除 | 全カラム削除           |

### データ変換の詳細

#### users テーブル

- **email**: 完全削除（PII 情報）
- **organization_id**: NULL 値設定後、カラム削除
- **username**: そのまま保持（ユーザ識別用）

#### benchmark_datasets テーブル

- **organization_id**: NULL 値設定後、カラム削除
- **input_text**, **expected_schema**: そのまま保持

#### 外部キー制約の変更

- `users.organization_id` → `organizations.id` の制約削除
- `benchmark_datasets.organization_id` → `organizations.id` の制約削除

## PII 削除ポリシー

### Bulk Export 時の削除対象データ項目

#### 完全削除項目

| テーブル      | カラム    | 削除理由             | 代替手段        |
| ------------- | --------- | -------------------- | --------------- |
| users         | email     | 個人特定可能情報     | username で識別 |
| organizations | -         | 組織特定情報         | 組織概念を削除  |
| exports       | file_path | システム内部パス情報 | -               |

#### 匿名化項目

| テーブル | カラム   | 匿名化方法           | 説明                  |
| -------- | -------- | -------------------- | --------------------- |
| users    | username | ハッシュ化または連番 | user_001, user_002 等 |

#### 保持項目とその理由

| テーブル           | カラム                            | 保持理由           |
| ------------------ | --------------------------------- | ------------------ |
| prompts            | format_instruction                | 核となる機能データ |
| prompts            | title                             | フォーマット識別用 |
| benchmark_datasets | input_text, expected_schema       | 評価用データセット |
| evaluations        | f1_score, is_latest, evaluated_at | 性能評価結果       |
| llm_models         | name, version, description        | モデル識別情報     |

### 初回ユーザ情報格納仕様

#### スタンドアロン版での識別方法

```sql
-- 初回起動時のデフォルトユーザ作成
INSERT INTO users (username, role) VALUES ('Standalone', 'admin');

-- 永続化不要な一時的なユーザ識別子使用
```

#### ユーザ識別の設計思想

- **SaaS 版**: email によるユニーク識別
- **スタンドアロン版**: username による識別
- **変換時**: created_by は数値 ID として保持、実際のユーザ情報は匿名化

### データ保護の実装指針

1. **最小データ原則**: 必要最小限のデータのみ保持
2. **匿名化の不可逆性**: 元の PII 情報への復元不可
3. **機能性の保持**: プロンプト評価機能に影響を与えない
4. **監査ログの分離**: エクスポート操作ログは別途管理
