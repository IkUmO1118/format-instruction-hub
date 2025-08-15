import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { AppDataSource, getDataSourceOptions } from './config/database.config';
import { AppConfig } from './config/app.config';
import { DatabaseSwitcher } from './utils/database-switcher';

import 'dotenv/config';

const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal Server Error' });
  }
);

async function bootstrap() {
  try {
    const config = AppConfig.getInstance();
    console.log(`Starting in ${config.getMode()} mode`);

    const dbSwitcher = new DatabaseSwitcher();
    await dbSwitcher.getConnection();

    const dataSourceOptions = getDataSourceOptions();
    
    // Only run migrations in production or when synchronize is disabled
    if (process.env.NODE_ENV !== 'development' || !dataSourceOptions.synchronize) {
      await AppDataSource.runMigrations();
    }

    const port = config.getApiConfig().port;
    const server = app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });

    const gracefulShutdown = async () => {
      console.log('Shutting down gracefully...');
      server.close(async () => {
        await AppDataSource.destroy();
        process.exit(0);
      });
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();

export default app;
