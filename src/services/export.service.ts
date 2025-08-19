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
import { Organization } from '../entities/Organization';
import { ExportUser } from '../entities/ExportUser';

export class ExportService {
  private isDev: boolean = process.env.NODE_ENV === 'development';

  constructor(private dataSource: DataSource) {}

  async exportToSQLite(exportType: 'full' | 'public'): Promise<string> {
    console.log('ExportService: Starting export, type:', exportType);

    // ディレクトリ作成
    if (!fs.existsSync('./exports')) {
      fs.mkdirSync('./exports');
      console.log('ExportService: Created exports directory');
    }

    const exportId = uuidv4();
    const exportPath = path.join('./exports', `export-${exportId}.db`);
    console.log('ExportService: Export path:', exportPath);

    // SQLiteデータベース作成
    console.log('ExportService: Creating SQLite database');
    const sqliteDataSource = await SQLiteInitializer.createNewDatabase(
      exportPath
    );
    console.log('ExportService: SQLite database created successfully');

    try {
      // 1. LLMModels（全て）
      console.log('ExportService: Copying LLM models');
      await this.copyLLMModels(sqliteDataSource);

      // 2. Organizations（BenchmarkDatasetsが参照するため先にコピー）
      console.log('ExportService: Copying organizations');
      await this.copyOrganizations(sqliteDataSource);

      // 3. Users（最小限）
      console.log('ExportService: Copying all users (full export)');
      await this.copyUsers(sqliteDataSource);

      // 初期ユーザーの追加
      console.log('ExportService: Adding initial user (public export)');
      await SQLiteInitializer.addInitialUser(sqliteDataSource);

      // 4. BenchmarkDatasets（OrganizationsとUsersの後）
      console.log('ExportService: Copying benchmark datasets');
      await this.copyBenchmarkDatasets(sqliteDataSource);

      // 5. Prompts（BenchmarkDatasetsの後）
      console.log('ExportService: Copying prompts');
      await this.copyPrompts(sqliteDataSource);

      // 6. Evaluations（関連するpromptのみ）
      console.log('ExportService: Copying evaluations');
      await this.copyEvaluations(sqliteDataSource);

      // 7. Configs（standalone設定を追加）
      console.log('ExportService: Adding standalone config');
      await this.addStandaloneConfig(sqliteDataSource);

      console.log('ExportService: Export completed successfully');
      return exportPath;
    } finally {
      console.log('ExportService: Destroying SQLite connection');
      await sqliteDataSource.destroy();
    }
  }

  private async copyLLMModels(sqliteDataSource: DataSource): Promise<void> {
    const models = await this.dataSource.getRepository(LlmModel).find();
    const sqliteRepo = sqliteDataSource.getRepository(LlmModel);

    for (const model of models) {
      await sqliteRepo.save(model);
    }
  }

  private async copyUsers(sqliteDataSource: DataSource): Promise<void> {
    const userRepo = this.dataSource.getRepository(User);
    const sqliteUserRepo = sqliteDataSource.getRepository(ExportUser);

    const users = await userRepo.find();

    for (const user of users) {
      // エクスポート用の最小限情報のみ（email, passwordは除外）
      const exportUser = new ExportUser();
      exportUser.id = user.id;
      exportUser.username = user.username;
      exportUser.role = user.role;
      exportUser.organizationId = user.organizationId;
      await sqliteUserRepo.save(exportUser);
    }
  }

  private async copyPrompts(sqliteDataSource: DataSource): Promise<void> {
    const promptRepo = this.dataSource.getRepository(Prompt);
    const sqlitePromptRepo = sqliteDataSource.getRepository(Prompt);
    const sqliteUserRepo = sqliteDataSource.getRepository(ExportUser);
    const sqliteDatasetRepo = sqliteDataSource.getRepository(BenchmarkDataset);

    const prompts = await promptRepo.find();

    for (const prompt of prompts) {
      // created_byのユーザーが存在することを確認
      const userExists = await sqliteUserRepo.findOne({
        where: { id: prompt.createdById },
      });

      if (!userExists) {
        console.log(
          `ExportService: User ${prompt.createdById} not found, skipping prompt ${prompt.id}`
        );
        continue;
      }

      // benchmark_dataset_idが存在することを確認
      const datasetExists = await sqliteDatasetRepo.findOne({
        where: { id: prompt.benchmarkDatasetId },
      });

      if (!datasetExists) {
        console.log(
          `ExportService: BenchmarkDataset ${prompt.benchmarkDatasetId} not found, skipping prompt ${prompt.id}`
        );
        continue;
      }

      await sqlitePromptRepo.save(prompt);
    }
  }

  private async copyBenchmarkDatasets(
    sqliteDataSource: DataSource
  ): Promise<void> {
    const datasetRepo = this.dataSource.getRepository(BenchmarkDataset);
    const sqliteDatasetRepo = sqliteDataSource.getRepository(BenchmarkDataset);
    const sqliteUserRepo = sqliteDataSource.getRepository(ExportUser);

    const datasets = await datasetRepo.find();

    for (const dataset of datasets) {
      // created_byのユーザーが存在することを確認
      const userExists = await sqliteUserRepo.findOne({
        where: { id: dataset.createdById },
      });

      if (!userExists) {
        console.log(
          `ExportService: User ${dataset.createdById} not found, skipping dataset ${dataset.id}`
        );
        continue;
      }

      // organizationIdがnullでない場合、組織が存在することを確認
      if (dataset.organizationId) {
        const sqliteOrgRepo = sqliteDataSource.getRepository(Organization);
        const orgExists = await sqliteOrgRepo.findOne({
          where: { id: dataset.organizationId },
        });

        if (!orgExists) {
          console.log(
            `ExportService: Organization ${dataset.organizationId} not found, setting to null for dataset ${dataset.id}`
          );
          // 組織が存在しない場合はnullに設定
          const datasetCopy = { ...dataset };
          datasetCopy.organizationId = null;
          await sqliteDatasetRepo.save(datasetCopy);
          continue;
        }
      }

      await sqliteDatasetRepo.save(dataset);
    }
  }

  private async copyEvaluations(sqliteDataSource: DataSource): Promise<void> {
    const evaluationRepo = this.dataSource.getRepository(Evaluation);
    const sqliteEvaluationRepo = sqliteDataSource.getRepository(Evaluation);
    const sqlitePromptRepo = sqliteDataSource.getRepository(Prompt);
    const sqliteLlmRepo = sqliteDataSource.getRepository(LlmModel);

    const evaluations = await evaluationRepo.find();

    for (const evaluation of evaluations) {
      // prompt_idが存在することを確認
      const promptExists = await sqlitePromptRepo.findOne({
        where: { id: evaluation.promptId },
      });

      if (!promptExists) {
        console.log(
          `ExportService: Prompt ${evaluation.promptId} not found, skipping evaluation ${evaluation.id}`
        );
        continue;
      }

      // model_idが存在することを確認
      const modelExists = await sqliteLlmRepo.findOne({
        where: { id: evaluation.modelId },
      });

      if (!modelExists) {
        console.log(
          `ExportService: Model ${evaluation.modelId} not found, skipping evaluation ${evaluation.id}`
        );
        continue;
      }

      await sqliteEvaluationRepo.save(evaluation);
    }
  }

  private async copyOrganizations(sqliteDataSource: DataSource): Promise<void> {
    const organizationRepo = this.dataSource.getRepository(Organization);
    const sqliteOrgRepo = sqliteDataSource.getRepository(Organization);

    const organizations = await organizationRepo.find();

    for (const org of organizations) {
      await sqliteOrgRepo.save(org);
    }
  }

  private async addStandaloneConfig(
    sqliteDataSource: DataSource
  ): Promise<void> {
    const configRepo = sqliteDataSource.getRepository(Config);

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
