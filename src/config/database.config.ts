import { DataSource, DataSourceOptions } from 'typeorm';
import 'dotenv/config';
import { getAllEntities, getStandaloneEntities } from '../entities';

export function getDataSourceOptions(): DataSourceOptions {
  const mode = process.env.APP_MODE || 'standalone';
  const isDevelopment = process.env.NODE_ENV === 'development';

  if (mode === 'saas') {
    return {
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_NAME || 'database',
      entities: getAllEntities(),
      migrations: ['src/migrations/postgres/**/*.ts'],
      synchronize: isDevelopment,
      logging: isDevelopment,
    };
  }

  return {
    type: 'sqlite',
    database: process.env.SQLITE_PATH || './data/standalone.db',
    entities: getStandaloneEntities(),
    migrations: ['src/migrations/sqlite/**/*.ts'],
    synchronize: isDevelopment,
    logging: isDevelopment,
  };
}

export const AppDataSource = new DataSource(getDataSourceOptions());

export async function initializeDatabase(): Promise<DataSource> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  return AppDataSource;
}
