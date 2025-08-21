# Architecture Documentation

## System Overview

The format-instruction-hub is a dual-mode system that operates in two configurations:

1. **SaaS Version**: Cloud-hosted service for collecting, validating, and managing format instruction data
2. **Standalone Version**: Local deployment for organizations requiring data sovereignty

## System Relationship Diagram

```mermaid
graph TB
    subgraph SaaS["🌐 SaaS Version"]
        subgraph Presentation["Presentation Layer"]
            API[API Gateway]
        end

        subgraph AppLayer["Application Layer"]
            Controllers[Controllers]
            Services[Services]
            Repositories[Repositories]
        end

        subgraph DataLayer["Data Layer"]
            PostgresDB[PostgreSQL Database]
        end

        API --> AppLayer
        AppLayer --> DataLayer
    end

    DataLayer --> BulkExport[📦 Bulk Export<br/>JSON]

    BulkExport --> StandaloneImport[📥 Import Process]

    subgraph Standalone["💻 Standalone Version"]
        StandaloneImport

        subgraph StandaloneApp["Application Layer"]
            StandaloneControllers[Controllers]
            StandaloneServices[Services]
            StandaloneRepositories[Repositories]
        end

        subgraph StandaloneData["Data Layer"]
            SQLiteDB[SQLite Database]
        end

        StandaloneImport --> StandaloneApp
        StandaloneApp --> StandaloneData
    end

```

## Backend Architecture

### Layer Structure

```mermaid
graph TB
    subgraph PresentationLayer["📱 Presentation Layer"]
        ExportController[📤 Export Controller]
        HealthController[🏥 Health Check Controller]

        subgraph ControllerFeatures["Controller Features"]
            HTTPHandling[HTTP Request/Response handling]
            InputValidation[Input validation]
            ResponseFormatting[Response formatting]
        end
    end

    subgraph BusinessLayer["⚙️ Business Layer"]
        ExportService[📦 Export Service]

        subgraph ServiceFeatures["Service Features"]
            BusinessLogic[Business logic implementation]
            ValidationRules[Validation rules]
            DataTransformation[Data transformation]
        end
    end

    subgraph DataAccessLayer["🗃️ Data Access Layer"]
        ExportRepository[📦 Export Repository]

        subgraph RepositoryFeatures["Repository Features"]
            DatabaseOps[Database operations]
            QueryOptimization[Query optimization]
            TransactionMgmt[Transaction management]
        end
    end

    subgraph DataLayer["💾 Data Layer"]
        FormatEntity[📄 Format Instruction Entity]
        UserEntity[👤 User Entity]

        subgraph EntityFeatures["Entity Features"]
            DataModel[Data model definition]
            DatabaseSchema[Database schema]
            Relationships[Relationships]
        end

        Database[(🏛️ Database<br/>PostgreSQL / SQLite)]
    end

    PresentationLayer --> BusinessLayer
    BusinessLayer --> DataAccessLayer
    DataAccessLayer --> DataLayer

    ExportController -.-> ExportService
    ExportService -.-> ExportRepository

```

#### データベース設計での差分

##### SaaS 版 (PostgreSQL)

- **スケーラビリティ**: パーティション、インデックス最適化
- **監査ログ**: 詳細なアクセスログと変更履歴

##### Standalone 版 (SQLite)

- **シンプルさ**: 単一ファイル データベース
- **移植性**: ファイルベースでの簡単な移動・複製
- **組み込み**: アプリケーションと一体化した配布
- **軽量**: 最小限のリソース使用量

この設計により、同一コードベースで両方の環境をサポートしながら、それぞれの特性に最適化された機能を提供できます。
