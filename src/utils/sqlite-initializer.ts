import { DataSource } from 'typeorm';
import { getStandaloneEntities } from '../entities';
import { StandaloneUser } from '../entities/standalone/User';

export class SQLiteInitializer {
  static async createNewDatabase(filepath: string): Promise<DataSource> {
    const dataSource = new DataSource({
      type: 'sqlite',
      database: filepath,
      entities: getStandaloneEntities(),
      synchronize: true,
      logging: false,
    });

    await dataSource.initialize();
    return dataSource;
  }

  static async addInitialUser(dataSource: DataSource): Promise<void> {
    const sqliteuserRepo = dataSource.getRepository(StandaloneUser);
    await sqliteuserRepo.save({
      username: 'Standalone',
      role: 'admin',
    });
  }
}
