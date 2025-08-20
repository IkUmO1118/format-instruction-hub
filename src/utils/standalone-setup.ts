import * as fs from 'fs';
import { SQLiteInitializer } from './sqlite-initializer';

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

      await dataSource.destroy();
      console.log('Standalone database initialized successfully');
    }
  }
}
