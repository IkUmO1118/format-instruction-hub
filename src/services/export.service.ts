import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import { SQLiteInitializer } from '../utils/sqlite-initializer';
import { LlmModel } from '../entities/LlmModel';
import { User } from '../entities/User';
import { Prompt } from '../entities/Prompt';
import { BenchmarkDataset } from '../entities/BenchmarkDataset';
import { Evaluation } from '../entities/Evaluation';
import { Config } from '../entities/Config';
import { StandaloneLlmModel } from '../entities/standalone/LlmModel';
import { StandaloneUser } from '../entities/standalone/User';
import { StandalonePrompt } from '../entities/standalone/Prompt';
import { StandaloneBenchmarkDataset } from '../entities/standalone/BenchmarkDataset';
import { StandaloneEvaluation } from '../entities/standalone/Evaluation';
import { StandaloneConfig } from '../entities/standalone/Config';

export class ExportService {
  constructor(private dataSource: DataSource) {}

  async exportToSQLite(): Promise<string> {
    // ディレクトリ作成
    if (!fs.existsSync('./exports')) {
      fs.mkdirSync('./exports');
    }

    const exportId = uuidv4();
    const exportPath = path.join('./exports', `export-${exportId}.db`);

    // SQLiteデータベース作成
    const sqliteDataSource = await SQLiteInitializer.createNewDatabase(
      exportPath
    );

    try {
      // 1. LLMModels（全て）
      await this.copyLLMModels(sqliteDataSource);

      // 3. Users（最小限）
      await this.copyUsers(sqliteDataSource);

      // 4. BenchmarkDatasets（OrganizationsとUsersの後）
      await this.copyBenchmarkDatasets(sqliteDataSource);

      // 5. Prompts（BenchmarkDatasetsの後）
      await this.copyPrompts(sqliteDataSource);

      // 6. Evaluations（関連するpromptのみ）
      await this.copyEvaluations(sqliteDataSource);

      // 7. Configs（standalone設定を追加）
      await this.addStandaloneConfig(sqliteDataSource);

      return exportPath;
    } finally {
      await sqliteDataSource.destroy();
    }
  }

  private async copyLLMModels(sqliteDataSource: DataSource): Promise<void> {
    const models = await this.dataSource.getRepository(LlmModel).find();
    const sqliteRepo = sqliteDataSource.getRepository(StandaloneLlmModel);

    for (const model of models) {
      await sqliteRepo.save(model);
    }
  }

  private async copyUsers(sqliteDataSource: DataSource): Promise<void> {
    const userRepo = this.dataSource.getRepository(User);
    const sqliteUserRepo = sqliteDataSource.getRepository(StandaloneUser);

    const users = await userRepo.find();

    for (const user of users) {
      // エクスポート用の最小限情報のみ（email, passwordは除外）
      const exportUser = new StandaloneUser();
      exportUser.id = user.id;
      exportUser.username = user.username;
      exportUser.role = user.role;
      await sqliteUserRepo.save(exportUser);
    }
  }

  private async copyPrompts(sqliteDataSource: DataSource): Promise<void> {
    const promptRepo = this.dataSource.getRepository(Prompt);
    const sqlitePromptRepo = sqliteDataSource.getRepository(StandalonePrompt);
    const sqliteUserRepo = sqliteDataSource.getRepository(StandaloneUser);
    const sqliteDatasetRepo = sqliteDataSource.getRepository(
      StandaloneBenchmarkDataset
    );

    const prompts = await promptRepo.find();

    for (const prompt of prompts) {
      await sqlitePromptRepo.save(prompt);
    }
  }

  private async copyBenchmarkDatasets(
    sqliteDataSource: DataSource
  ): Promise<void> {
    const datasetRepo = this.dataSource.getRepository(BenchmarkDataset);
    const sqliteDatasetRepo = sqliteDataSource.getRepository(
      StandaloneBenchmarkDataset
    );
    const sqliteUserRepo = sqliteDataSource.getRepository(StandaloneUser);

    const datasets = await datasetRepo.find();

    for (const dataset of datasets) {
      await sqliteDatasetRepo.save(dataset);
    }
  }

  private async copyEvaluations(sqliteDataSource: DataSource): Promise<void> {
    const evaluationRepo = this.dataSource.getRepository(Evaluation);
    const sqliteEvaluationRepo =
      sqliteDataSource.getRepository(StandaloneEvaluation);
    const sqlitePromptRepo = sqliteDataSource.getRepository(StandalonePrompt);
    const sqliteLlmRepo = sqliteDataSource.getRepository(StandaloneLlmModel);

    const evaluations = await evaluationRepo.find();

    for (const evaluation of evaluations) {
      await sqliteEvaluationRepo.save(evaluation);
    }
  }

  private async addStandaloneConfig(
    sqliteDataSource: DataSource
  ): Promise<void> {
    const configRepo = sqliteDataSource.getRepository(StandaloneConfig);

    const standaloneConfig = new Config();
    standaloneConfig.mode = 'Standalone';
    standaloneConfig.settings_json = {
      database_path: './data/standalone.db',
      enable_logging: true,
      max_export_size: '100MB',
    };

    await configRepo.save(standaloneConfig);
  }
}
