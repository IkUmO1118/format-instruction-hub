import * as fs from 'fs';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { SQLiteInitializer } from './sqlite-initializer';
import { StandaloneConfig } from '../entities/standalone/Config';

export class StandaloneSetup {
  static async checkAndInitialize(): Promise<void> {
    const dbPath = './data/standalone.db';

    // データベースファイルが存在しない場合
    if (!fs.existsSync(dbPath)) {
      console.log('No database found. Creating new standalone database...');

      // dataディレクトリ作成
      if (!fs.existsSync('./data')) {
        fs.mkdirSync('./data');
      }

      // 新規データベース作成
      const dataSource = await SQLiteInitializer.createNewDatabase(dbPath);

      // 初期データ投入
      await this.insertInitialData(dataSource);

      await dataSource.destroy();
      console.log('Standalone database initialized successfully');
    }
  }

  private static async insertInitialData(
    dataSource: DataSource
  ): Promise<void> {
    // 初期ユーザー
    await SQLiteInitializer.addInitialUser(dataSource);

    // スタンドアロン設定
    const configRepo = dataSource.getRepository(StandaloneConfig);
    await configRepo.save({
      mode: 'Standalone',
      config_json: {
        initialized_at: new Date(),
        version: '1.0.0',
      },
    });
  }
}
