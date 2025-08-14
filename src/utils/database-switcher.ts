import { DataSource, EntityManager, Repository, EntityTarget } from 'typeorm';
import { AppDataSource } from '../config/database.config';

export class DatabaseSwitcher {
  private dataSource: DataSource;

  constructor() {
    this.dataSource = AppDataSource;
  }

  async getConnection(): Promise<DataSource> {
    if (!this.dataSource.isInitialized) {
      await this.dataSource.initialize();
    }
    return this.dataSource;
  }

  async runMigrations(): Promise<void> {
    const connection = await this.getConnection();
    await connection.runMigrations();
  }

  async getRepository<T extends import('typeorm').ObjectLiteral>(
    entity: EntityTarget<T>
  ): Promise<Repository<T>> {
    const connection = await this.getConnection();
    return connection.getRepository(entity);
  }

  async transaction<T>(
    work: (manager: EntityManager) => Promise<T>
  ): Promise<T> {
    const connection = await this.getConnection();
    return connection.transaction(work);
  }
}
