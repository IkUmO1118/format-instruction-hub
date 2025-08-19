import { DataSource } from 'typeorm';
import { getAllEntities } from '../entities';
import { User } from '../entities/User';
import { ExportUser } from '../entities/ExportUser';
import { get } from 'http';

export class SQLiteInitializer {
  static async createNewDatabase(filepath: string): Promise<DataSource> {
    const dataSource = new DataSource({
      type: 'sqlite',
      database: filepath,
      entities: getAllEntities(),
      synchronize: true,
      logging: false,
    });

    await dataSource.initialize();
    return dataSource;
  }

  static async addInitialUser(dataSource: DataSource): Promise<void> {
    const userRepo = dataSource.getRepository(ExportUser);
    await userRepo.save({
      username: 'Admin',
      role: 'admin',
      email: null, // Exportではemailは除外
    });
  }
}
