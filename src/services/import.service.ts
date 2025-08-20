import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';

export class ImportService {
  constructor(private dataSource: DataSource) {}

  async initializeFromSQLite(sqlitePath: string): Promise<void> {
    if (!fs.existsSync(sqlitePath)) {
      throw new Error('SQLite file not found');
    }

    if (!fs.existsSync('./data')) {
      fs.mkdirSync('./data');
    }

    const targetPath = './data/standalone.db';
    fs.copyFileSync(sqlitePath, targetPath);

    console.log('Database initialized from:', sqlitePath);
  }

  async validateDatabase(): Promise<boolean> {
    try {
      const userCount = await this.dataSource.getRepository('users').count();
      const llmCount = await this.dataSource
        .getRepository('llm_models')
        .count();

      return userCount > 0 && llmCount > 0;
    } catch (error) {
      return false;
    }
  }
}
