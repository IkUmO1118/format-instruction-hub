import * as fs from 'fs';
import * as path from 'path';
import 'dotenv/config';

interface DatabaseConfig {
  type: 'postgres' | 'sqlite';
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  database: string;
}

interface ApiConfig {
  port: number;
  cors: boolean;
}

interface Features {
  fileUpload: boolean;
  userManagement: boolean;
}

export class AppConfig {
  private static instance: AppConfig;
  private config: any;

  private constructor() {
    this.loadConfig();
  }

  static getInstance(): AppConfig {
    if (!AppConfig.instance) {
      AppConfig.instance = new AppConfig();
    }
    return AppConfig.instance;
  }

  private loadConfig(): void {
    const mode = process.env.APP_MODE || 'standalone';
    const node = process.env.NODE_ENV || 'production';

    // Default configuration
    this.config = {
      node,
      mode,
      database: {
        type: mode === 'saas' ? 'postgres' : 'sqlite',
        database:
          mode === 'saas' ? 'format_instruction_hub_db' : 'data/standalone.db',
      },
      api: {
        port: 3000,
        cors: true,
      },
      features: {
        fileUpload: true,
        userManagement: mode === 'saas',
      },
    };

    // Try to load from config file
    try {
      const configPath = path.join(
        process.cwd(),
        'config',
        `config.${mode}.json`
      );
      if (fs.existsSync(configPath)) {
        const fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        this.config = { ...this.config, ...fileConfig };
      }
    } catch (error) {
      // Use defaults if config file loading fails
    }

    // Override with environment variables
    if (process.env.DB_HOST) this.config.database.host = process.env.DB_HOST;
    if (process.env.DB_PORT)
      this.config.database.port = parseInt(process.env.DB_PORT);
    if (process.env.DB_USERNAME)
      this.config.database.username = process.env.DB_USERNAME;
    if (process.env.DB_PASSWORD)
      this.config.database.password = process.env.DB_PASSWORD;
    if (process.env.DB_DATABASE)
      this.config.database.database = process.env.DB_DATABASE;
    if (process.env.API_PORT)
      this.config.api.port = parseInt(process.env.API_PORT);
  }
  getNode(): 'development' | 'production' {
    return this.config.node;
  }

  getMode(): 'saas' | 'standalone' {
    return this.config.mode;
  }

  getDatabaseConfig(): DatabaseConfig {
    return this.config.database;
  }

  getApiConfig(): ApiConfig {
    return this.config.api;
  }

  getFeatures(): Features {
    return this.config.features;
  }
}
