# 技術面談想定Q&A

## はじめに

このドキュメントは、format-instruction-hub プロジェクトの技術面談で想定される質問と回答をまとめたものです。

医療分野でのオンプレミスデプロイメントの実現性と技術的課題について重点的に検討しています。

---

## 1. データベース設計・アーキテクチャ関連

### Q1: このDDL設計にした理由は何ですか？

**A1:**
DDL設計では以下の考慮を重視しました：

**1. SaaS vs Standalone の差分を最小化**
```sql
-- SaaS版は organizations テーブルを持つ
CREATE TABLE organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    -- ...
);

-- Standalone版では organizations を削除し、シンプルに
-- users テーブルから organization_id も削除
```
- 同じコードベースで両方の環境を動作させるため、共通部分を最大化
- 差分は外部キー制約の有無程度に留める

**2. 正規化と非正規化のバランス**
```sql
-- evaluations テーブルで is_latest フラグを管理
CREATE TABLE evaluations (
    -- ...
    is_latest BOOLEAN DEFAULT true,
    -- ...
);
```
- パフォーマンスを考慮し、最新評価を高速に取得できる非正規化
- ただし、データの整合性は十分に担保

**3. 医療データ特有の要件を考慮**
- PII（個人情報）削除機能をBulk Exportで実装
- 監査ログ要件に備えたタイムスタンプ設計

### Q2: SaaS版とStandalone版でなぜPostgreSQLとSQLiteを使い分けたのですか？

**A2:**
要件と運用特性の違いに基づいて選択しました：

**SaaS版（PostgreSQL）の理由：**
- **スケーラビリティ**: マルチテナント環境での大量データ処理
- **同時接続**: 複数ユーザーの並行アクセス
- **データ整合性**: ACID特性による厳密なトランザクション制御
- **運用性**: バックアップ、レプリケーション、監視ツールの充実

**Standalone版（SQLite）の理由：**
- **シンプルデプロイ**: 単一ファイルでの配布・管理
- **オフライン動作**: ネットワーク接続不要での完全動作
- **軽量性**: 小規模環境での低リソース消費
- **医療機関の要件**: セキュリティポリシーによる外部接続制限対応

```typescript
// database-switcher.ts で動的切り替え
const config = AppConfig.getInstance();
if (config.getMode() === 'standalone') {
    // SQLite接続
    return new DataSource({ type: 'sqlite', database: 'data/standalone.db' });
} else {
    // PostgreSQL接続
    return new DataSource({ type: 'postgres', host: '...', ... });
}
```

### Q3: エンティティクラスを SaaS用とStandalone用で分けた設計判断の理由は？

**A3:**
**TypeORMの制約と保守性を考慮しました：**

**1. TypeORMのメタデータ制約**
```typescript
// SaaS版エンティティ
@Entity('users')
export class User {
    @Column()
    email!: string;
    
    @ManyToOne(() => Organization)
    organization!: Organization;
}

// Standalone版エンティティ
@Entity('users') 
export class StandaloneUser {
    // emailカラム自体が存在しない
    // organizationリレーションも存在しない
    @Column()
    username!: string;
}
```

**2. 型安全性の担保**
- コンパイル時に存在しないカラムへのアクセスを防止
- IDEでの自動補完でも適切なプロパティのみ表示

**3. 将来の機能拡張性**
- SaaS版特有の機能（組織管理、課金など）を追加しやすい設計
- Standalone版の軽量性を維持

---

## 2. セキュリティ・データプライバシー関連

### Q4: Bulk Export時のPII削除について、どのような設計になっていますか？

**A4:**
**段階的なデータ匿名化を実装しています：**

```typescript
// export.service.ts
private async copyUsers(sqliteDataSource: DataSource): Promise<void> {
    const users = await userRepo.find();
    
    for (const user of users) {
        // PII完全削除
        const exportUser = new StandaloneUser();
        exportUser.id = user.id;
        exportUser.username = `user_${user.id}`; // 匿名化
        exportUser.role = user.role;
        // email, organization_id は削除
        await sqliteUserRepo.save(exportUser);
    }
}
```

**削除・匿名化ポリシー：**
1. **完全削除項目**: email（個人特定可能情報）
2. **匿名化項目**: username → user_001形式
3. **保持項目**: 機能に必要な最小限データのみ
4. **不可逆性**: 元データへの復元は不可能

**医療データ保護への配慮：**
- 最小データ原則の徹底
- GDPR/医療法等のコンプライアンス要件対応

### Q5: 認証認可を今回実装しなかった理由と、将来実装する場合の設計は？

**A5:**
**段階的開発の戦略的判断です：**

**今回見送りの理由：**
1. **プロトタイプフェーズ**: 核となるビジネスロジックの検証優先
2. **技術検証重点**: データ変換・エクスポート機能の実装検証
3. **面談効率性**: 認証画面よりもAPI設計の議論を重視

**将来実装時の設計方針：**
```typescript
// 設計済みの拡張ポイント
export class Prompt {
    @Column({ name: 'created_by' })
    createdById!: number; // ユーザー識別子は既存
}

// 認証ミドルウェア追加予定
app.use('/api/prompts', authMiddleware, promptRoutes);
```

**実装予定技術：**
- **SaaS版**: JWT + リフレッシュトークン
- **Standalone版**: セッションベース認証（シンプル性重視）

---

## 3. デプロイメント・オペレーション関連

### Q6: オンプレミス環境でのデプロイメント戦略について教えてください。

**A6:**
**医療機関の制約環境を考慮した段階的デプロイを想定：**

**1. デプロイメント形態**
```bash
# 単一バイナリでの配布
./format-instruction-api-linux

# 設定ファイルでの動作制御
config/config.standalone.json
```

**2. システム要件**
- **最小要件**: Linux OS、4GB RAM、10GB Storage
- **推奨要件**: Ubuntu 20.04+ / RHEL 8+、8GB RAM、50GB SSD
- **ネットワーク**: インターネット接続不要（完全オフライン動作）

**3. 運用考慮事項**
```bash
# ヘルスチェック
GET /health
# レスポンス: {"status": "ok", "mode": "standalone"}

# ログ管理
logs/
├── app.log          # アプリケーションログ
├── error.log        # エラーログ
└── access.log       # アクセスログ
```

**4. バックアップ戦略**
- SQLiteファイル単体でのシンプルバックアップ
- 設定ファイル含めたディレクトリ全体のスナップショット対応

### Q7: 医療機関特有の運用要件（可用性、セキュリティ）への対応は？

**A7:**
**医療システムの運用要件を考慮しました：**

**1. 可用性要件**
```typescript
// app.ts - グレースフルシャットダウン
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

const gracefulShutdown = async () => {
    console.log('Shutting down gracefully...');
    server.close(async () => {
        await AppDataSource.destroy(); // DB接続完全終了
        process.exit(0);
    });
};
```

**2. セキュリティ要件**
- **データ暗号化**: SQLiteファイル自体の暗号化対応準備済み
- **アクセス制限**: ファイルシステムレベルでの権限管理
- **監査ログ**: 全API操作のロギング実装

**3. 医療システム統合考慮**
- **HL7 FHIR**: 将来的な医療システム連携APIの拡張ポイント確保
- **セキュリティポリシー**: 組織のセキュリティ要件に応じた設定調整可能

---

## 4. パフォーマンス・スケーラビリティ関連

### Q8: 大量データ処理時のパフォーマンス対策について説明してください。

**A8:**
**段階的最適化を実装済み：**

**1. データベースレベル最適化**
```sql
-- 複合インデックス設計
CREATE INDEX idx_prompts_user_dataset ON prompts(created_by, benchmark_dataset_id);
CREATE INDEX idx_evaluations_prompt_latest ON evaluations(prompt_id, is_latest);
CREATE INDEX idx_evaluations_model_score ON evaluations(model_id, f1_score DESC);
```

**2. アプリケーションレベル最適化**
```typescript
// prompt.service.ts - 最適化クエリ
const queryBuilder = this.promptRepo
    .createQueryBuilder('prompt')
    .leftJoinAndSelect('prompt.evaluations', 'eval', 
        'eval.is_latest = :isLatest', { isLatest: true })
    .orderBy('eval.f1_score', 'DESC', 'NULLS LAST')
    .skip(skip).take(limit);
```

**3. Export処理の最適化**
```typescript
// 大量データのストリーミング処理
private async copyLargeTable(sqliteDataSource: DataSource): Promise<void> {
    const BATCH_SIZE = 1000;
    // バッチ処理でメモリ効率化
}
```

### Q9: システムのボトルネックになりそうな部分と対策は？

**A9:**
**予想ボトルネックと対策：**

**1. Bulk Export処理**
```typescript
// 非同期処理での対応
app.post('/api/export', async (req, res) => {
    // バックグラウンドジョブとして実行
    const jobId = await exportQueue.add('bulk-export', { ... });
    res.json({ jobId, status: 'processing' });
});
```

**2. 評価データ取得クエリ**
- 問題: `is_latest` フラグでの複雑な結合
- 対策: マテリアライズドビューまたはキャッシュレイヤー

**3. ファイルI/O（SQLite）**
```typescript
// WALモード有効化でパフォーマンス向上
"synchronize": false,
"extra": {
    "journal_mode": "WAL",
    "synchronous": "NORMAL"
}
```

---

## 5. テスト戦略関連

### Q10: テスト戦略について、どのような方針で設計しましたか？

**A10:**
**多層テスト戦略を採用：**

**1. Unit Test戦略**
```typescript
// prompt.unit.test.ts
describe('PromptService', () => {
    it('should create prompt with valid data', async () => {
        const mockRepo = { save: jest.fn().mockReturnValue(mockPrompt) };
        const service = new PromptService(mockDataSource);
        
        const result = await service.create(validPromptData);
        expect(result.title).toBe('Test Prompt');
    });
});
```

**2. E2E Test戦略**
```typescript
// prompt.e2e.test.ts  
describe('/api/prompts', () => {
    it('should return paginated prompts', async () => {
        const response = await request(app)
            .get('/api/prompts?page=1&limit=10')
            .expect(200);
            
        expect(response.body.data).toHaveLength(10);
        expect(response.body.total).toBeGreaterThan(0);
    });
});
```

**3. データベース切り替えテスト**
- SaaS版とStandalone版の両方での動作確認
- 設定切り替えによる動作差分の検証

**4. Integration Test（将来拡張）**
- Export/Import処理の end-to-end 検証
- 大量データでのパフォーマンステスト

---

## 6. 設計思想・アーキテクチャ関連

### Q11: なぜClean Architectureのレイヤー構造を採用したのですか？

**A11:**
**医療システムの特性を考慮した設計判断：**

**1. 保守性の重要性**
```
src/
├── controllers/    # Presentation Layer
├── services/      # Business Logic Layer  
├── entities/      # Data Layer
└── utils/         # Infrastructure Layer
```

**2. テスタビリティ**
- 各層の独立性により単体テストが容易
- モック化によるテストの高速化

**3. 技術変更への対応**
```typescript
// データベース切り替えが容易
class DatabaseSwitcher {
    async getConnection(): Promise<DataSource> {
        // 設定に応じてPostgreSQL/SQLiteを動的選択
    }
}
```

**4. 医療システム特有の要件**
- 規制要件変更への対応
- 監査要件への拡張性

### Q12: 同一コードベースで2つのモードを実現する設計の利点と課題は？

**A12:**
**戦略的な設計選択の結果です：**

**利点：**
1. **開発効率性**: 重複コード削減、バグ修正の一元管理
2. **機能同期**: SaaS版の改善がStandalone版にも反映
3. **保守性**: 単一コードベースでの運用コスト削減

**課題と対策：**
```typescript
// 1. 設定管理の複雑性 → AppConfigクラスで一元管理
class AppConfig {
    getMode(): 'saas' | 'standalone' {
        return process.env.APP_MODE || 'standalone';
    }
}

// 2. エンティティ管理 → 明確な分離
if (config.getMode() === 'standalone') {
    this.promptRepo = dataSource.getRepository(StandalonePrompt);
}
```

**3. テストの複雑性**
- 両モードでのテスト実行
- 環境固有のテストケース管理

---

## 7. 将来拡張・スケーラビリティ関連

### Q13: このシステムを本格運用する場合、どのような拡張が必要ですか？

**A13:**
**段階的拡張ロードマップ：**

**フェーズ1: 認証・認可機能**
```typescript
// JWT認証の実装
app.use('/api', authMiddleware);

// ロールベースアクセス制御
@RequireRole('admin')
async deletePrompt(id: number) { ... }
```

**フェーズ2: リアルタイムLLM評価**
```typescript
// 実際のLLMとの連携
class EvaluationService {
    async evaluatePrompt(promptId: number, modelId: number) {
        // OpenAI API等との連携
        const result = await llmClient.evaluate(prompt, model);
        return this.calculateF1Score(result, expectedOutput);
    }
}
```

**フェーズ3: 高可用性対応**
- PostgreSQLマスター・スレーブ構成
- Redis キャッシュレイヤー
- ロードバランサー対応

**フェーズ4: 監視・運用機能**
```typescript
// メトリクス収集
app.get('/metrics', metricsMiddleware);

// ヘルスチェック拡張
app.get('/health', healthCheckController);
```

### Q14: マイクロサービス化を検討する場合の分割ポイントは？

**A14:**
**ビジネスドメインに基づく分割：**

**1. サービス分割案**
```
├── UserService       # ユーザー・組織管理
├── PromptService      # プロンプト管理
├── EvaluationService  # 評価・LLM連携
└── ExportService      # データエクスポート
```

**2. 分割の利点・課題**
- **利点**: 独立デプロイ、技術スタック選択自由度
- **課題**: 分散トランザクション、ネットワーク通信コスト
- **医療システム特有**: データ整合性要件の高さ

**3. 段階的移行戦略**
- Modular Monolith → Microservices
- 医療機関の運用体制に応じた適切な複雑さレベル

---

## 8. 医療分野特有の課題関連

### Q15: 医療機関での導入時に想定される課題と対策は？

**A15:**
**医療機関特有の課題への対応策：**

**1. セキュリティ・コンプライアンス**
- **課題**: 厳格なセキュリティポリシー
- **対策**: 
  ```typescript
  // データ暗号化オプション
  const config = {
      database: {
          encrypt: true,
          ssl: { require: true }
      }
  };
  ```

**2. IT運用体制**
- **課題**: 限られたIT人材
- **対策**: 
  - シンプルな運用手順書作成
  - 自動化スクリプト提供
  - リモートサポート体制

**3. 既存システム連携**
```typescript
// HL7 FHIR対応準備
interface FHIRResource {
    resourceType: string;
    id: string;
    // 医療システムとの連携インターフェース
}
```

**4. 段階的導入**
- **PoC環境**: 小規模検証環境での動作確認
- **ステージング**: 本格運用前の検証環境
- **本番移行**: 段階的なデータ移行

---

## 9. 技術選択・判断根拠関連

### Q16: TypeScript + Express.jsの技術選択理由は？

**A16:**
**医療システム開発での実績と保守性を重視：**

**1. TypeScript採用理由**
```typescript
// 型安全性によるランタイムエラー削減
interface PromptCreateRequest {
    title: string;
    formatInstruction: string;
    createdById: number;
    benchmarkDatasetId: number;
}
```
- **医療データ**: ゼロトレラント要件への対応
- **長期保守**: 型情報による保守性向上
- **チーム開発**: IDEサポートでの開発効率化

**2. Express.js採用理由**
- **枯れた技術**: 豊富な実績・ドキュメント
- **医療機関**: 保守的な技術選択が好まれる
- **学習コスト**: エンジニア採用・教育コストの削減

**3. TypeORM採用理由**
```typescript
// データベース抽象化
@Entity('prompts')
export class Prompt {
    // PostgreSQL/SQLite両対応
}
```

### Q17: 他の技術選択肢と比較検討した結果はありますか？

**A17:**
**比較検討結果：**

**1. フレームワーク比較**

| 技術 | 利点 | 欠点 | 医療適合性 |
|------|------|------|-----------|
| Express.js | 実績豊富、シンプル | パフォーマンス | ⭐⭐⭐⭐⭐ |
| Fastify | 高性能 | 学習コスト | ⭐⭐⭐⭐ |
| NestJS | 構造化 | 重厚 | ⭐⭐⭐ |

**2. データベース比較**

| 技術 | SaaS適性 | Standalone適性 | 選択理由 |
|------|----------|----------------|----------|
| PostgreSQL | ⭐⭐⭐⭐⭐ | ⭐⭐ | スケーラビリティ |
| SQLite | ⭐ | ⭐⭐⭐⭐⭐ | オフライン動作 |
| MongoDB | ⭐⭐⭐ | ⭐⭐ | 医療系ではRDB優位 |

---

## 10. エラーハンドリング・ロバストネス関連

### Q18: システムの障害対応・エラーハンドリング戦略は？

**A18:**
**多層防御によるロバストネス確保：**

**1. アプリケーション層**
```typescript
// 包括的エラーハンドリング
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack);
    
    if (err instanceof ValidationError) {
        return res.status(400).json({ error: err.message });
    }
    
    res.status(500).json({ error: 'Internal Server Error' });
});
```

**2. データベース層**
```typescript
// サービス層でのエラーハンドリング
async create(data: CreatePromptDto): Promise<Prompt> {
    try {
        return await this.promptRepo.save(data);
    } catch (error) {
        if (error.code === '23505') { // UNIQUE制約違反
            throw new ConflictException('Prompt already exists');
        }
        throw error;
    }
}
```

**3. 運用監視**
```typescript
// ヘルスチェック拡張
app.get('/health', async (req, res) => {
    const checks = await Promise.allSettled([
        checkDatabase(),
        checkFileSystem(), 
        checkMemoryUsage()
    ]);
    
    res.json({
        status: checks.every(c => c.status === 'fulfilled') ? 'ok' : 'error',
        details: checks
    });
});
```

### Q19: データ整合性を保つための仕組みは？

**A19:**
**ACID特性とアプリケーション層での制御：**

**1. データベース制約**
```sql
-- 外部キー制約
ALTER TABLE prompts 
ADD CONSTRAINT FK_prompts_benchmark_dataset_id 
FOREIGN KEY (benchmark_dataset_id) REFERENCES benchmark_datasets(id);

-- CHECK制約
ALTER TABLE users 
ADD CONSTRAINT CHK_users_role 
CHECK (role IN ('admin', 'user'));
```

**2. アプリケーション層バリデーション**
```typescript
// class-validator使用
export class CreatePromptDto {
    @IsNotEmpty()
    @MaxLength(255)
    title: string;
    
    @IsNotEmpty()
    formatInstruction: string;
    
    @IsPositive()
    benchmarkDatasetId: number;
}
```

**3. トランザクション管理**
```typescript
// 複数テーブル更新の整合性確保
await this.dataSource.transaction(async manager => {
    const prompt = await manager.save(Prompt, promptData);
    await manager.save(Evaluation, evaluationData);
});
```

---

## 11. 実装詳細・アルゴリズム関連

### Q20: プロンプト一覧取得のソート機能で、なぜ「NULLS LAST」を指定したのですか？

**A20:**
**データの実情とUX観点からの判断です：**

```typescript
// prompt.service.ts
if (sortBy === 'f1_score') {
    // NULL値を最後に配置
    queryBuilder.orderBy('eval.f1_score', order, 'NULLS LAST');
}
```

**理由：**
1. **評価未済データの存在**: 新規作成されたプロンプトは評価前でf1_scoreがNULL
2. **ユーザー体験**: 評価済みの有用なデータを上位に表示
3. **PostgreSQL/SQLite互換性**: 両DBでの一貫した動作

**代替案との比較：**
- `NULLS FIRST`: 未評価データが上位に来てしまい、ユーザビリティが低下
- NULL値フィルタリング: 新規データが表示されない問題

### Q21: このSQLクエリの実行計画と最適化について説明してください。

**A21:**
```typescript
// 複雑な結合クエリ
const queryBuilder = this.promptRepo
    .createQueryBuilder('prompt')
    .leftJoinAndSelect('prompt.createdBy', 'createdBy')
    .leftJoinAndSelect('prompt.benchmarkDataset', 'benchmarkDataset')
    .innerJoinAndSelect(
        'prompt.evaluations', 
        'eval',
        'eval.is_latest = :isLatest AND eval.modelId = :modelId',
        { isLatest: true, modelId }
    );
```

**実行計画の分析：**
1. **INNER JOIN**: `is_latest = true`条件で評価済みプロンプトのみ取得
2. **LEFT JOIN**: ユーザー・データセット情報はオプショナル
3. **複合インデックス**: `(prompt_id, is_latest, model_id)`で高速化

**最適化ポイント：**
```sql
-- 事前作成した複合インデックス
CREATE INDEX idx_evaluations_prompt_model_latest 
ON evaluations(prompt_id, model_id, is_latest) 
WHERE is_latest = true;
```

### Q22: TypeORMのQueryBuilderを使った理由とRepository パターンとの使い分けは？

**A22:**
**複雑性とパフォーマンスのバランスを考慮：**

**QueryBuilder採用理由：**
```typescript
// 条件が動的に変わる複雑なクエリ
const queryBuilder = this.promptRepo.createQueryBuilder('prompt');

if (options.modelId) {
    queryBuilder.andWhere('eval.modelId = :modelId', { modelId: options.modelId });
}

if (options.sort_by === 'f1_score') {
    queryBuilder.orderBy('eval.f1_score', options.order, 'NULLS LAST');
} else {
    queryBuilder.orderBy('prompt.created_at', options.order);
}
```

**Repository パターンとの使い分け：**
- **QueryBuilder**: 動的フィルタリング、ソート、ページング
- **Repository**: シンプルなCRUD操作
```typescript
// シンプルな操作はRepository
async findById(id: number): Promise<Prompt | null> {
    return await this.promptRepo.findOne({
        where: { id },
        relations: ['createdBy', 'benchmarkDataset'],
    });
}
```

---

## 12. パフォーマンス・最適化関連

### Q23: Export処理で大量データを扱う際のメモリ効率化をどう実装しますか？

**A23:**
**ストリーミング処理とバッチ処理の組み合わせ：**

**現在の実装課題：**
```typescript
// 問題のある実装例
const prompts = await promptRepo.find(); // 全データをメモリにロード
for (const prompt of prompts) {
    await sqlitePromptRepo.save(prompt);
}
```

**改善実装：**
```typescript
// ストリーミング + バッチ処理
private async copyPromptsOptimized(sqliteDataSource: DataSource): Promise<void> {
    const BATCH_SIZE = 1000;
    let offset = 0;
    let hasMore = true;

    while (hasMore) {
        const prompts = await this.promptRepo
            .createQueryBuilder('prompt')
            .skip(offset)
            .take(BATCH_SIZE)
            .getMany();

        if (prompts.length === 0) {
            hasMore = false;
            break;
        }

        // バッチ挿入
        await sqliteDataSource.transaction(async manager => {
            await manager.save(StandalonePrompt, prompts);
        });

        offset += BATCH_SIZE;
        
        // メモリ解放のための明示的なGC hint
        if (global.gc) global.gc();
    }
}
```

**メモリ使用量比較：**
- **改善前**: O(n) - 全データサイズ
- **改善後**: O(BATCH_SIZE) - 一定メモリ使用量

### Q24: データベース接続プールの設定とコネクション管理について説明してください。

**A24:**
**本番環境でのリソース管理を考慮：**

```typescript
// database.config.ts での最適化設定
export const AppDataSource = new DataSource({
    // ...
    extra: {
        // PostgreSQL用設定
        max: 20,          // 最大接続数
        min: 5,           // 最小接続数
        acquire: 30000,   // 接続取得タイムアウト
        idle: 10000,      // アイドル時間
        evict: 1000,      // 接続確認間隔
        
        // SQLite用設定（Standalone）
        journal_mode: 'WAL',     // Write-Ahead Logging
        synchronous: 'NORMAL',   // パフォーマンス重視
        cache_size: -64000,      // 64MB キャッシュ
    }
});
```

**接続プール監視：**
```typescript
// 接続プール状態の監視
app.get('/api/pool-status', (req, res) => {
    const pool = AppDataSource.driver.pool;
    res.json({
        totalConnections: pool.totalCount,
        activeConnections: pool.activeCount,
        idleConnections: pool.idleCount,
        waitingClients: pool.waitingCount
    });
});
```

---

## 13. API設計・インターフェース設計関連

### Q25: RESTful APIの設計原則をどう適用しましたか？

**A25:**
**Richardson成熟度モデルのレベル2を目標：**

**1. リソースベースURL設計**
```typescript
// routes/index.ts
app.use('/api/prompts', promptRoutes);       // プロンプトリソース
app.use('/api/benchmarks', benchmarkRoutes); // ベンチマークリソース
app.use('/api/evaluation', evaluationRoutes); // 評価リソース
```

**2. HTTPメソッドの適切な使用**
```typescript
// prompt.routes.ts
router.get('/', promptController.getAll);      // GET: 一覧取得
router.get('/:id', promptController.getById);  // GET: 個別取得
router.post('/', promptController.create);     // POST: 作成
router.put('/:id', promptController.update);   // PUT: 更新
router.delete('/:id', promptController.delete); // DELETE: 削除
```

**3. 適切なHTTPステータスコード**
```typescript
// prompt.controller.ts
async create(req: Request, res: Response) {
    try {
        const prompt = await this.promptService.create(req.body);
        res.status(201).json(prompt); // 201 Created
    } catch (error) {
        if (error instanceof ValidationError) {
            res.status(400).json({ error: error.message }); // 400 Bad Request
        } else {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
}
```

**4. 一貫性のあるレスポンス形式**
```typescript
// 一覧取得のレスポンス形式統一
interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}
```

### Q26: APIのバージョニング戦略について検討したことはありますか？

**A26:**
**将来の機能拡張を見据えた設計考慮：**

**1. URL パスバージョニング（推奨）**
```typescript
// 将来的な実装例
app.use('/api/v1', v1Routes);
app.use('/api/v2', v2Routes);

// 現在はv1として実装
app.use('/api', v1Routes); // デフォルトはv1
```

**2. ヘッダーベースバージョニング**
```typescript
// Accept ヘッダーでのバージョン指定
app.use((req, res, next) => {
    const acceptHeader = req.headers.accept;
    if (acceptHeader?.includes('application/vnd.api.v2+json')) {
        req.apiVersion = 'v2';
    } else {
        req.apiVersion = 'v1'; // デフォルト
    }
    next();
});
```

**3. 後方互換性の戦略**
- **非破壊的変更**: フィールド追加は既存APIで対応
- **破壊的変更**: 新バージョンAPIで対応
- **廃止予定API**: Deprecation ヘッダーでクライアントに通知

---

## 14. 問題解決・デバッグ関連

### Q27: 実際の開発で遭遇した技術的課題と解決方法を教えてください。

**A27:**
**TypeORMのエンティティ分離での実際の問題：**

**問題: 動的エンティティ切り替えでの型安全性**
```typescript
// 問題のあるコード
constructor(dataSource: DataSource) {
    if (config.getMode() === 'standalone') {
        this.promptRepo = dataSource.getRepository('StandalonePrompt'); // 文字列指定
    } else {
        this.promptRepo = dataSource.getRepository('Prompt');
    }
}
```

**解決策: Union型とtype guards**
```typescript
// 改善されたコード
type PromptEntity = Prompt | StandalonePrompt;
type PromptRepository = Repository<PromptEntity>;

constructor(dataSource: DataSource) {
    const config = AppConfig.getInstance();
    this.isStandalone = config.getMode() === 'standalone';

    if (this.isStandalone) {
        this.promptRepo = dataSource.getRepository(StandalonePrompt);
    } else {
        this.promptRepo = dataSource.getRepository(Prompt);
    }
}

// type guard for runtime type checking
private isStandalonePrompt(prompt: PromptEntity): prompt is StandalonePrompt {
    return this.isStandalone;
}
```

### Q28: デバッグ時に使用するツールやテクニックはありますか？

**A28:**
**段階的デバッグアプローチ：**

**1. ログレベル別の出力**
```typescript
// utils/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
    levels: { error: 0, warn: 1, info: 2, debug: 3 },
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({ filename: 'error.log', level: 'error' }),
        new winston.transports.File({ filename: 'combined.log' })
    ]
});

// サービス内でのデバッグログ
async findAll(options: FindOptions): Promise<PaginatedResponse> {
    logger.debug('findAll called with options:', options);
    
    try {
        const queryBuilder = this.buildQuery(options);
        logger.debug('Generated SQL:', queryBuilder.getSql());
        
        const [items, total] = await queryBuilder.getManyAndCount();
        logger.info(`Retrieved ${items.length} items out of ${total}`);
        
        return { data: items, total, page: options.page, limit: options.limit };
    } catch (error) {
        logger.error('findAll failed:', error);
        throw error;
    }
}
```

**2. TypeORMクエリログ有効化**
```typescript
// database.config.ts
export const AppDataSource = new DataSource({
    // ...
    logging: process.env.NODE_ENV === 'development' ? 'all' : ['error'],
    logger: 'advanced-console',
    // SQL実行時間の測定
    maxQueryExecutionTime: 1000, // 1秒以上のクエリをログ出力
});
```

**3. リクエスト・レスポンスのトレーシング**
```typescript
// middleware/request-logger.ts
app.use((req, res, next) => {
    const requestId = uuidv4();
    req.requestId = requestId;
    
    logger.info('Request started', {
        requestId,
        method: req.method,
        url: req.url,
        userAgent: req.get('user-agent')
    });
    
    const startTime = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        logger.info('Request completed', {
            requestId,
            statusCode: res.statusCode,
            duration: `${duration}ms`
        });
    });
    
    next();
});
```

---

## 15. コード品質・リファクタリング関連

### Q29: このコードをリファクタリングするとしたら、どの部分をどう改善しますか？

**A29:**
**具体的な改善ポイント：**

**1. サービス層の責務分離**
```typescript
// 改善前: PromptService が大きすぎる
export class PromptService {
    async findAll(options) { /* 複雑なクエリ構築 */ }
    async create(data) { /* バリデーション + 保存 */ }
    async delete(id) { /* 関連データ削除処理 */ }
}

// 改善後: 責務を分離
export class PromptQueryBuilder {
    buildFindAllQuery(options: FindOptions) { /* クエリ構築専用 */ }
}

export class PromptValidator {
    async validateCreateData(data: CreatePromptDto) { /* バリデーション専用 */ }
}

export class PromptService {
    constructor(
        private queryBuilder: PromptQueryBuilder,
        private validator: PromptValidator
    ) {}
    
    async findAll(options) {
        const query = this.queryBuilder.buildFindAllQuery(options);
        return await query.getManyAndCount();
    }
}
```

**2. 設定管理の改善**
```typescript
// 改善前: 直接環境変数アクセス
const dbHost = process.env.DB_HOST || 'localhost';

// 改善後: 設定スキーマとバリデーション
import Joi from 'joi';

const configSchema = Joi.object({
    database: Joi.object({
        host: Joi.string().required(),
        port: Joi.number().port().default(5432),
        username: Joi.string().required(),
        password: Joi.string().required()
    }).required()
});

export class ConfigValidator {
    static validate(config: any) {
        const { error, value } = configSchema.validate(config);
        if (error) {
            throw new Error(`Config validation failed: ${error.message}`);
        }
        return value;
    }
}
```

**3. エラーハンドリングの統一**
```typescript
// 改善前: 各所で異なるエラーハンドリング
catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong' });
}

// 改善後: カスタムエラークラスと統一ハンドラー
export class BusinessLogicError extends Error {
    constructor(
        public readonly code: string,
        public readonly statusCode: number,
        message: string
    ) {
        super(message);
    }
}

export class ValidationError extends BusinessLogicError {
    constructor(message: string) {
        super('VALIDATION_ERROR', 400, message);
    }
}

// 統一エラーハンドラー
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof BusinessLogicError) {
        return res.status(err.statusCode).json({
            error: { code: err.code, message: err.message }
        });
    }
    
    logger.error('Unhandled error:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
});
```

### Q30: コードレビューで指摘されそうなポイントはありますか？

**A30:**
**自己評価による改善ポイント：**

**1. 型安全性の強化**
```typescript
// 指摘されそうなポイント
async findAll(options: any): Promise<any> { // any型の使用
    // ...
}

// 改善版
interface FindPromptOptions {
    page?: number;
    limit?: number;
    modelId?: number;
    sort_by?: 'created_at' | 'f1_score';
    order?: 'ASC' | 'DESC';
}

async findAll(options: FindPromptOptions): Promise<PaginatedResponse<Prompt>> {
    // ...
}
```

**2. マジックナンバーの定数化**
```typescript
// 指摘されそうなポイント
const limit = options.limit || 10; // マジックナンバー
const skip = (page - 1) * limit;

// 改善版
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

const limit = Math.min(options.limit || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
```

**3. 例外処理の具体化**
```typescript
// 指摘されそうなポイント
catch (error) {
    throw error; // そのまま再スロー
}

// 改善版
catch (error) {
    if (error.code === '23505') { // PostgreSQL UNIQUE制約違反
        throw new ConflictError('Prompt with this title already exists');
    }
    if (error.code === '23503') { // 外部キー制約違反
        throw new ValidationError('Referenced benchmark dataset does not exist');
    }
    throw new DatabaseError('Database operation failed', error);
}
```

**4. リソースリークの防止**
```typescript
// 指摘されそうなポイント
const fileStream = fs.createReadStream(filePath);
return fileStream; // close処理なし

// 改善版
async exportToFile(filePath: string): Promise<void> {
    const fileStream = fs.createWriteStream(filePath);
    try {
        await this.writeDataToStream(fileStream);
    } finally {
        fileStream.end();
        // ストリーム終了の確実な待機
        await new Promise((resolve) => fileStream.on('finish', resolve));
    }
}
```

---

## 16. 並行処理・非同期処理関連

### Q31: Export処理とAPIレスポンスの非同期化はどう実装しますか？

**A31:**
**長時間処理の非同期化戦略：**

```typescript
// 現在の同期実装
app.post('/api/export', async (req, res) => {
    const exportPath = await this.exportService.exportToSQLite();
    res.download(exportPath);
});

// 改善: 非同期ジョブとポーリング
interface ExportJob {
    id: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    filePath?: string;
    error?: string;
    createdAt: Date;
}

const exportJobs = new Map<string, ExportJob>();

app.post('/api/export', async (req, res) => {
    const jobId = uuidv4();
    exportJobs.set(jobId, {
        id: jobId,
        status: 'pending',
        createdAt: new Date()
    });
    
    // バックグラウンドで処理開始
    setImmediate(async () => {
        try {
            exportJobs.get(jobId)!.status = 'processing';
            const filePath = await this.exportService.exportToSQLite();
            exportJobs.get(jobId)!.status = 'completed';
            exportJobs.get(jobId)!.filePath = filePath;
        } catch (error) {
            exportJobs.get(jobId)!.status = 'failed';
            exportJobs.get(jobId)!.error = error.message;
        }
    });
    
    res.status(202).json({ jobId, message: 'Export job started' });
});

// ジョブ状態確認API
app.get('/api/export/:jobId', (req, res) => {
    const job = exportJobs.get(req.params.jobId);
    if (!job) {
        return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
});

// ファイルダウンロードAPI
app.get('/api/export/:jobId/download', (req, res) => {
    const job = exportJobs.get(req.params.jobId);
    if (!job || job.status !== 'completed') {
        return res.status(400).json({ error: 'Export not ready' });
    }
    res.download(job.filePath!);
});
```

### Q32: データベース処理での並行性制御はどう考慮しましたか？

**A32:**
**トランザクション分離レベルとロック戦略：**

```typescript
// 評価データの更新競合対策
async updateLatestEvaluation(promptId: number, newEvaluation: Evaluation) {
    return await this.dataSource.transaction(
        'READ_COMMITTED', // 分離レベル指定
        async manager => {
            // 1. 既存の最新評価フラグを無効化
            await manager.update(
                Evaluation,
                { promptId, is_latest: true },
                { is_latest: false }
            );
            
            // 2. 新しい評価を最新として保存
            newEvaluation.is_latest = true;
            await manager.save(Evaluation, newEvaluation);
        }
    );
}

// 悲観的ロックでの競合回避
async incrementViewCount(promptId: number): Promise<void> {
    await this.dataSource.transaction(async manager => {
        // SELECT FOR UPDATE でロック取得
        const prompt = await manager
            .createQueryBuilder(Prompt, 'prompt')
            .setLock('pessimistic_write')
            .where('prompt.id = :id', { id: promptId })
            .getOne();
            
        if (prompt) {
            prompt.viewCount = (prompt.viewCount || 0) + 1;
            await manager.save(prompt);
        }
    });
}
```

---

## 17. セキュリティ・バリデーション関連

### Q33: SQLインジェクション対策とパラメータ化クエリの実装について説明してください。

**A33:**
**TypeORMによる自動的な対策と追加措置：**

**1. TypeORM QueryBuilderによる保護**
```typescript
// 安全な実装 - パラメータバインディング
const prompts = await this.promptRepo
    .createQueryBuilder('prompt')
    .where('prompt.title ILIKE :search', { search: `%${searchTerm}%` })
    .andWhere('prompt.created_by = :userId', { userId })
    .getMany();

// 危険な実装例（使用禁止）
const sql = `SELECT * FROM prompts WHERE title LIKE '%${searchTerm}%'`;
```

**2. 動的クエリでの入力検証**
```typescript
// バリデーション付きクエリ構築
class PromptQueryBuilder {
    private validateSortColumn(sortBy: string): string {
        const allowedColumns = ['created_at', 'f1_score', 'title'];
        if (!allowedColumns.includes(sortBy)) {
            throw new ValidationError(`Invalid sort column: ${sortBy}`);
        }
        return sortBy;
    }
    
    private validateOrder(order: string): 'ASC' | 'DESC' {
        if (order.toUpperCase() !== 'ASC' && order.toUpperCase() !== 'DESC') {
            throw new ValidationError(`Invalid sort order: ${order}`);
        }
        return order.toUpperCase() as 'ASC' | 'DESC';
    }
    
    buildQuery(options: FindOptions) {
        const sortBy = this.validateSortColumn(options.sort_by || 'created_at');
        const order = this.validateOrder(options.order || 'DESC');
        
        return this.promptRepo
            .createQueryBuilder('prompt')
            .orderBy(`prompt.${sortBy}`, order);
    }
}
```

### Q34: アップロードファイルのセキュリティ対策はどう実装しますか？

**A34:**
**多層防御によるファイルセキュリティ：**

```typescript
// multer設定でのセキュリティ対策
import multer from 'multer';
import path from 'path';

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, './uploads/');
    },
    filename: (req, file, cb) => {
        // 安全なファイル名生成
        const ext = path.extname(file.originalname);
        const safeName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}${ext}`;
        cb(null, safeName);
    }
});

const fileFilter = (req: any, file: any, cb: any) => {
    // MIMEタイプの厳密チェック
    const allowedMimes = ['application/x-sqlite3', 'application/octet-stream'];
    if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type'), false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
        files: 1
    }
});

// ファイル内容の検証
async validateSQLiteFile(filePath: string): Promise<boolean> {
    try {
        // SQLiteファイルヘッダーの検証
        const header = await fs.promises.readFile(filePath, { encoding: 'binary', flag: 'r' });
        const sqliteSignature = 'SQLite format 3\x00';
        
        if (!header.startsWith(sqliteSignature)) {
            throw new Error('Invalid SQLite file format');
        }
        
        // データベース接続テスト
        const testDb = new DataSource({
            type: 'sqlite',
            database: filePath,
            synchronize: false
        });
        
        await testDb.initialize();
        await testDb.query('SELECT 1'); // 基本的な接続テスト
        await testDb.destroy();
        
        return true;
    } catch (error) {
        throw new ValidationError('Invalid or corrupted database file');
    }
}
```

---

## 18. テスト・品質保証関連

### Q35: モックとスタブの使い分けをどう判断しましたか？

**A35:**
**テスト対象の特性に応じた選択：**

**1. 外部依存性はモック**
```typescript
// データベースアクセスのモック
describe('PromptService', () => {
    let service: PromptService;
    let mockRepository: jest.Mocked<Repository<Prompt>>;
    
    beforeEach(() => {
        mockRepository = {
            save: jest.fn(),
            findOne: jest.fn(),
            createQueryBuilder: jest.fn(),
        } as any;
        
        service = new PromptService(mockRepository);
    });
    
    it('should create prompt with valid data', async () => {
        const mockPrompt = { id: 1, title: 'Test' };
        mockRepository.save.mockResolvedValue(mockPrompt);
        
        const result = await service.create({ title: 'Test' });
        
        expect(mockRepository.save).toHaveBeenCalledWith({ title: 'Test' });
        expect(result).toEqual(mockPrompt);
    });
});
```

**2. 内部ロジックはスタブ**
```typescript
// 設定値の固定化
describe('ExportService', () => {
    beforeEach(() => {
        // AppConfig のスタブ化
        jest.spyOn(AppConfig, 'getInstance').mockReturnValue({
            getMode: () => 'saas',
            getDatabaseConfig: () => ({ type: 'postgres', database: 'test' })
        } as any);
    });
});
```

**3. 時間依存処理のモック**
```typescript
// 現在時刻の固定化
describe('Timestamp dependent tests', () => {
    beforeAll(() => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date('2024-01-01'));
    });
    
    afterAll(() => {
        jest.useRealTimers();
    });
});
```

### Q36: E2Eテストでのデータベース状態管理はどう実装しましたか？

**A36:**
**各テストの独立性を保つ戦略：**

```typescript
// テスト用データベースセットアップ
describe('Prompts E2E', () => {
    let app: Application;
    let dataSource: DataSource;
    
    beforeAll(async () => {
        // テスト専用データベース
        dataSource = new DataSource({
            type: 'sqlite',
            database: ':memory:', // インメモリDB
            synchronize: true,
            entities: [Prompt, User, BenchmarkDataset],
        });
        
        await dataSource.initialize();
        app = createTestApp(dataSource);
    });
    
    beforeEach(async () => {
        // 各テスト前にデータベースをクリーン
        const entities = dataSource.entityMetadatas;
        for (const entity of entities) {
            const repository = dataSource.getRepository(entity.name);
            await repository.clear();
        }
        
        // テスト用初期データ挿入
        await this.seedTestData();
    });
    
    afterAll(async () => {
        await dataSource.destroy();
    });
    
    it('should return paginated prompts', async () => {
        const response = await request(app)
            .get('/api/prompts?page=1&limit=5')
            .expect(200);
            
        expect(response.body.data).toHaveLength(5);
        expect(response.body.total).toBeGreaterThan(0);
    });
});

// テストデータ生成ファクトリー
class TestDataFactory {
    static createPrompt(overrides: Partial<Prompt> = {}): Prompt {
        return {
            id: Math.floor(Math.random() * 1000),
            title: 'Test Prompt',
            formatInstruction: 'Test format instruction',
            createdById: 1,
            benchmarkDatasetId: 1,
            created_at: new Date(),
            updated_at: new Date(),
            ...overrides
        } as Prompt;
    }
    
    static async seedPrompts(dataSource: DataSource, count: number = 10) {
        const repository = dataSource.getRepository(Prompt);
        const prompts = Array.from({ length: count }, (_, i) => 
            this.createPrompt({ id: i + 1, title: `Test Prompt ${i + 1}` })
        );
        await repository.save(prompts);
        return prompts;
    }
}
```

---

## 19. テスト環境設定・構成関連（テスト専門）

### Q37: Jest設定の詳細とTypeScript連携について説明してください。

**A37:**
**TypeScriptプロジェクトに最適化したJest設定：**

```javascript
// jest.config.js
module.exports = {
    preset: 'ts-jest',                    // TypeScript用プリセット
    testEnvironment: 'node',              // Node.js環境での実行
    coverageDirectory: 'coverage',        // カバレッジレポート出力先
    collectCoverageFrom: [
        'src/**/*.ts',                    // 全TypeScriptファイルを対象
        '!src/entities/**/*.ts',          // エンティティは除外
        '!src/migrations/**/*.ts'         // マイグレーションは除外
    ],
    testMatch: [
        '**/__tests__/**/*.ts',
        '**/?(*.)+(spec|test).ts'
    ],
    transform: {
        '^.+\\.ts$': 'ts-jest'            // TypeScriptファイルの変換
    }
};
```

**設計判断の理由：**
1. **エンティティ除外**: データクラスのみでロジックなし
2. **マイグレーション除外**: スキーマ定義のみで実行ロジックなし
3. **Node環境**: サーバーサイドアプリケーションの特性

**TypeScript連携の利点：**
- 型チェック: テストコードも静的解析対象
- IntelliSense: IDE補完でテスト効率向上
- リファクタリング: 型情報による安全な変更

### Q38: テストスクリプトの使い分け戦略について説明してください。

**A38:**
**package.jsonでの階層的テスト実行：**

```json
{
  "scripts": {
    "test:unit": "jest --testPathPatterns=unit",
    "test:e2e": "jest --testPathPatterns=e2e", 
    "test:db": "ts-node src/utils/test-connection.ts",
    "test:db:saas": "APP_MODE=saas ts-node src/utils/test-connection.ts",
    "test:db:standalone": "APP_MODE=standalone ts-node src/utils/test-connection.ts"
  }
}
```

**使い分け戦略：**

**1. 開発段階別**
- **開発中**: `npm run test:unit` - 高速フィードバック
- **機能完成**: `npm run test:e2e` - 統合動作確認
- **デプロイ前**: 両方実行 - 完全な動作保証

**2. デバッグ段階別**
```bash
# DB接続問題の切り分け
npm run test:db:saas        # SaaS版DB接続確認
npm run test:db:standalone  # Standalone版DB接続確認

# 機能レベル別
npm run test:unit          # ロジック問題の確認
npm run test:e2e          # API・統合問題の確認
```

**3. CI/CD での活用**
```yaml
# GitHub Actions例
- name: Run Unit Tests
  run: npm run test:unit
- name: Run E2E Tests  
  run: npm run test:e2e
```

---

## 20. 単体テスト（Unit Test）実装関連（テスト専門）

### Q39: TypeORMの複雑なモッキング実装について詳しく説明してください。

**A39:**
**階層的モック戦略の実装：**

```typescript
// prompt.unit.test.ts での実装
jest.mock('typeorm', () => {
    const originalModule = jest.requireActual('typeorm');
    return {
        ...originalModule,
        DataSource: jest.fn(),
        Repository: jest.fn(),
        QueryBuilder: jest.fn(),
    };
});

describe('PromptService', () => {
    let mockQueryBuilder: any;
    
    beforeEach(() => {
        // QueryBuilderのチェーンメソッド対応
        mockQueryBuilder = {
            createQueryBuilder: jest.fn().mockReturnThis(),
            leftJoinAndSelect: jest.fn().mockReturnThis(),
            innerJoinAndSelect: jest.fn().mockReturnThis(), 
            where: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            take: jest.fn().mockReturnThis(),
            getManyAndCount: jest.fn(),
        };
    });
});
```

**複雑なクエリのモック検証：**
```typescript
it('should sort by F1 score in ascending order', async () => {
    await promptService.findAll({
        sort_by: 'f1_score',
        order: 'ASC',
    });

    // 複雑なorderBy呼び出しの検証
    expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'eval.f1_score',
        'ASC', 
        'NULLS LAST'  // PostgreSQL特有の構文も検証
    );
});
```

**モック設計の利点：**
1. **実行速度**: DB接続不要で高速テスト
2. **独立性**: 外部依存なしの単体テスト
3. **予測可能性**: モックデータで確定的結果

### Q40: 複雑なサービス層ロジックのテスト実装について説明してください。

**A40:**
**評価データ処理の詳細テスト：**

```typescript
it('should process evaluations and set latest_f1_score', async () => {
    const mockPromptsWithEvaluations = [{
        id: 1,
        title: 'Prompt 1',
        evaluations: [{ f1_score: 0.85, is_latest: true }],
    }] as Prompt[];

    mockQueryBuilder.getManyAndCount.mockResolvedValue([
        mockPromptsWithEvaluations, 1
    ]);

    const result = await promptService.findAll({});

    // ビジネスロジックの検証
    expect(result.data[0].latest_f1_score).toBe(0.85);
    expect(result.data[0].latest_evaluation).toEqual({
        f1_score: 0.85,
        is_latest: true,
    });
});
```

**エラーハンドリングのテスト：**
```typescript
it('should throw error for invalid benchmark dataset ID', async () => {
    const dbError = new Error('Foreign key constraint violation');
    mockPromptRepo.save.mockRejectedValue(dbError);

    await expect(promptService.create(promptData)).rejects.toThrow(dbError);
});
```

**境界値テストの実装：**
```typescript
it('should handle pagination correctly', async () => {
    await promptService.findAll({ page: 2, limit: 5 });

    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(5);  // (page-1) * limit
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
});
```

---

## 21. E2Eテスト実装関連（テスト専門）

### Q41: supertestを使った包括的なAPIテスト実装について説明してください。

**A41:**
**階層的E2Eテスト設計：**

```typescript
// prompt.e2e.test.ts での実装構造
describe('Prompt API E2E Tests', () => {
    let app: express.Application;
    let dataSource: DataSource;
    
    beforeAll(async () => {
        // インメモリDB設定
        dataSource = new DataSource({
            type: 'sqlite',
            database: ':memory:',
            entities: [/* all entities */],
            synchronize: true,
            logging: false,
        });

        // Express アプリケーション構築
        app = express();
        app.use(helmet());
        app.use(cors());
        app.use('/api/prompts', createPromptRoutes(dataSource));
    });
});
```

**機能別テストグループ化：**
```typescript
describe('1. Prompt Lifecycle Tests (CRUD Operations)', () => {
    // CREATE, READ, UPDATE, DELETE の網羅的テスト
});

describe('2. Filtering and Sorting Tests', () => {
    // クエリパラメータでの動的フィルタリング・ソート
});

describe('3. Error Cases', () => {
    // 400, 404, 500 エラーの体系的テスト
});

describe('4. Performance Tests', () => {
    // 1000件データでの応答時間測定
});
```

**APIレスポンス検証の詳細：**
```typescript
it('should create a new prompt successfully', async () => {
    const response = await request(app)
        .post('/api/prompts')
        .send(promptData)
        .expect(200);

    expect(response.body).toMatchObject({
        id: expect.any(Number),
        title: promptData.title,
        created_at: expect.any(String),
        updated_at: expect.any(String),
    });
});
```

### Q42: テストデータのセットアップとクリーンアップ戦略について説明してください。

**A42:**
**各テスト独立性確保の仕組み：**

```typescript
beforeEach(async () => {
    await dataSource.synchronize(true); // DBスキーマリセット
    await setupTestData();              // 基本テストデータ作成
    await cleanupPrompts();             // プロンプトデータクリア
});

async function setupTestData() {
    // Organization → User → Model → Dataset の順で作成
    testOrganization = organizationRepo.create({
        name: 'Test Organization',
        description: 'Test organization for E2E tests',
    });
    await organizationRepo.save(testOrganization);
    
    // ... 他のエンティティも同様
}
```

**テストデータファクトリーパターン：**
```typescript
async function createTestPrompt(overrides: Partial<any> = {}) {
    const defaultData = {
        title: 'Test Prompt',
        formatInstruction: 'This is a test prompt content',
        createdById: testUser.id,
        benchmarkDatasetId: testDataset.id,
    };
    
    return { ...defaultData, ...overrides };
}

// 大量データ生成
async function seedPrompts(count: number): Promise<Prompt[]> {
    const prompts: Prompt[] = [];
    for (let i = 1; i <= count; i++) {
        const prompt = promptRepo.create({
            title: `Prompt ${i}`,
            formatInstruction: `Content for prompt ${i}`,
            // ...
        });
        prompts.push(await promptRepo.save(prompt));
    }
    return prompts;
}
```

**クリーンアップの徹底性：**
- **synchronize(true)**: スキーマレベルでの完全リセット
- **個別テーブルクリア**: 特定エンティティのみクリア
- **外部キー制約**: リレーション整合性の自動保証

---

## 22. パフォーマンステスト関連（テスト専門）

### Q43: 大量データでの性能測定とアサーション実装について説明してください。

**A43:**
**系統的なパフォーマンステスト実装：**

```typescript
describe('4. Performance Tests', () => {
    beforeEach(async () => {
        await seedPrompts(1000); // 1000件のテストデータ生成
    }, 20000); // タイムアウト20秒に延長

    it('should handle pagination with 1000 records efficiently', async () => {
        const startTime = Date.now();

        const response = await request(app)
            .get(`/api/prompts?modelId=${testModel.id}&page=1&limit=50`)
            .expect(200);

        const endTime = Date.now();
        const responseTime = endTime - startTime;

        // 機能とパフォーマンス両方を検証
        expect(response.body.items).toHaveLength(0);
        expect(responseTime).toBeLessThan(1000); // 1秒以内
    });
});
```

**複数リクエスト安定性の測定：**
```typescript
it('should maintain response time consistency across multiple requests', async () => {
    const responseTimes: number[] = [];

    for (let i = 0; i < 5; i++) {
        const startTime = Date.now();
        await request(app)
            .get(`/api/prompts?modelId=${testModel.id}&page=${i + 1}&limit=100`)
            .expect(200);
        
        responseTimes.push(Date.now() - startTime);
    }

    // 平均応答時間の検証
    const averageResponseTime = 
        responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length;
    expect(averageResponseTime).toBeLessThan(1000);

    // 応答時間の一貫性検証
    const maxResponseTime = Math.max(...responseTimes);
    const minResponseTime = Math.min(...responseTimes);
    const variance = maxResponseTime - minResponseTime;
    expect(variance).toBeLessThan(2000);
});
```

**パフォーマンステスト設計思想：**
1. **現実的負荷**: 1000件データでの実用性確認
2. **一貫性確保**: 複数実行での安定性
3. **段階的検証**: ページング・ソート・フィルタ組み合わせ

### Q44: 並行処理とデータ整合性のテストについて説明してください。

**A44:**
**並行性テストの実装：**

```typescript
it('should handle concurrent prompt creation', async () => {
    const promises = [];

    // 10個の並行リクエスト生成
    for (let i = 0; i < 10; i++) {
        const promptData = await createTestPrompt({
            title: `Concurrent Prompt ${i}`,
        });
        promises.push(request(app).post('/api/prompts').send(promptData));
    }

    const responses = await Promise.all(promises);

    // 全リクエストの成功確認
    responses.forEach((response) => {
        expect(response.status).toBe(200);
        expect(response.body.id).toBeDefined();
    });

    // IDの一意性確認
    const uniqueIds = new Set(responses.map((r) => r.body.id));
    expect(uniqueIds.size).toBe(10); // 全IDが一意である
});
```

**データ整合性の検証：**
```typescript
it('should maintain data integrity when creating prompts', async () => {
    const promptData = await createTestPrompt();
    const response = await request(app).post('/api/prompts').send(promptData);
    
    const promptId = response.body.id;
    
    // リレーションの完全性確認
    const getResponse = await request(app)
        .get(`/api/prompts/${promptId}`)
        .expect(200);

    expect(getResponse.body.createdBy.id).toBe(testUser.id);
    expect(getResponse.body.benchmarkDataset.id).toBe(testDataset.id);
});
```

---

## 23. テスト保守性・拡張性関連（テスト専門）

### Q45: テストコードのリファクタリングと保守戦略について説明してください。

**A45:**
**テストコードの構造化戦略：**

```typescript
// テストデータファクトリーの抽象化
class TestDataFactory {
    static createPrompt(overrides: Partial<Prompt> = {}): Prompt {
        return {
            id: Math.floor(Math.random() * 1000),
            title: 'Test Prompt',
            formatInstruction: 'Test format instruction',
            createdById: 1,
            benchmarkDatasetId: 1,
            created_at: new Date(),
            updated_at: new Date(),
            ...overrides
        } as Prompt;
    }
    
    static async seedPrompts(dataSource: DataSource, count: number = 10) {
        const repository = dataSource.getRepository(Prompt);
        const prompts = Array.from({ length: count }, (_, i) => 
            this.createPrompt({ id: i + 1, title: `Test Prompt ${i + 1}` })
        );
        await repository.save(prompts);
        return prompts;
    }
}
```

**共通テストヘルパーの実装：**
```typescript
// test-helpers.ts
export class TestHelpers {
    static async cleanupDatabase(dataSource: DataSource) {
        const entities = dataSource.entityMetadatas;
        for (const entity of entities) {
            const repository = dataSource.getRepository(entity.name);
            await repository.clear();
        }
    }
    
    static createMockQueryBuilder() {
        return {
            createQueryBuilder: jest.fn().mockReturnThis(),
            leftJoinAndSelect: jest.fn().mockReturnThis(),
            innerJoinAndSelect: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            take: jest.fn().mockReturnThis(),
            getManyAndCount: jest.fn(),
        };
    }
}
```

**テストの段階的発展パターン：**
1. **Phase 1**: 基本CRUD機能のテスト
2. **Phase 2**: 複雑クエリ・フィルタリング機能
3. **Phase 3**: パフォーマンス・並行性テスト
4. **Phase 4**: エラーケース・境界値テスト

### Q46: 双方向モード（SaaS/Standalone）のテスト戦略について説明してください。

**A46:**
**環境切り替えテストの実装戦略：**

```typescript
// 環境変数による動的テスト実行
describe('Mode-specific Tests', () => {
    const originalMode = process.env.APP_MODE;
    
    afterEach(() => {
        process.env.APP_MODE = originalMode;
    });

    describe('SaaS Mode', () => {
        beforeEach(() => {
            process.env.APP_MODE = 'saas';
        });
        
        it('should use PostgreSQL entities in SaaS mode', async () => {
            // SaaS モードでのエンティティテスト
        });
    });

    describe('Standalone Mode', () => {
        beforeEach(() => {
            process.env.APP_MODE = 'standalone';
        });
        
        it('should use SQLite entities in Standalone mode', async () => {
            // Standalone モードでのエンティティテスト
        });
    });
});
```

**モード固有機能のテスト：**
```typescript
// 設定レベルでの切り替えテスト
describe('Database Switcher', () => {
    it('should connect to SQLite in standalone mode', async () => {
        process.env.APP_MODE = 'standalone';
        const switcher = new DatabaseSwitcher();
        const dataSource = await switcher.getConnection();
        
        expect(dataSource.options.type).toBe('sqlite');
        expect(dataSource.options.database).toContain('.db');
    });
    
    it('should connect to PostgreSQL in SaaS mode', async () => {
        process.env.APP_MODE = 'saas';
        const switcher = new DatabaseSwitcher();
        const dataSource = await switcher.getConnection();
        
        expect(dataSource.options.type).toBe('postgres');
        expect(dataSource.options.database).toBeDefined();
    });
});
```

**CI/CDでの両モードテスト自動化：**
```yaml
# GitHub Actions での実装例
test-saas:
  runs-on: ubuntu-latest
  env:
    APP_MODE: saas
  steps:
    - run: npm run test:unit
    - run: npm run test:e2e

test-standalone:
  runs-on: ubuntu-latest  
  env:
    APP_MODE: standalone
  steps:
    - run: npm run test:unit
    - run: npm run test:e2e
```

---

## まとめ

本システムは、医療機関でのオンプレミス運用を前提とした設計となっており、以下の特徴があります：

### 技術的優位性
1. **SaaS/Standalone統一アーキテクチャ**による保守効率化
2. **医療データ特有の要件**（PII削除、オフライン動作）への対応
3. **段階的拡張性**を考慮した設計

### 運用面での配慮
1. **シンプルデプロイメント**によるIT運用負荷軽減
2. **包括的エラーハンドリング**による安定性確保
3. **詳細ドキュメント**による技術移転の容易さ

### テスト戦略の充実性
1. **多層テストアプローチ**: Unit・E2E・パフォーマンステスト
2. **双方向モード対応**: SaaS・Standaloneでの動作保証
3. **継続的品質保証**: 自動化された包括的テスト実行

### 将来性
1. **マイクロサービス化**への移行パス
2. **リアルタイムLLM評価**等の機能拡張
3. **医療システム標準**（HL7 FHIR等）への対応準備

このアーキテクチャにより、医療分野での実用的なオンプレミスシステムとして機能し、段階的な機能拡張が可能な基盤を提供できます。