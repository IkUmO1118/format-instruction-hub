import * as fs from 'fs';
import { SQLiteInitializer } from './sqlite-initializer';
import { DataSource } from 'typeorm';
import { StandaloneConfig } from '../entities/standalone/Config';

export class StandaloneSetup {
  static async checkAndInitialize(): Promise<void> {
    const dbPath = './data/standalone.db';

    // データベースファイルが存在しない場合
    if (!fs.existsSync(dbPath)) {
      // dataディレクトリ作成
      if (!fs.existsSync('./data')) {
        fs.mkdirSync('./data');
      }

      // 新規データベース作成
      const dataSource = await SQLiteInitializer.createNewDatabase(dbPath);

      await this.insertInitialData(dataSource);

      await dataSource.destroy();
      console.log('Standalone database initialized successfully');
    }
  }

  private static async insertInitialData(
    dataSource: DataSource
  ): Promise<void> {
    const configRepo = dataSource.getRepository(StandaloneConfig);
    await configRepo.save({
      mode: 'Standalone' as const,
      settings_json: {
        maxUsers: 10,
        features: ['basic_export'],
        rateLimit: 50,
      },
    });
  }
}
