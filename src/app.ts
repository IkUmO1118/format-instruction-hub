import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { AppDataSource, getDataSourceOptions } from './config/database.config';
import { AppConfig } from './config/app.config';
import { DatabaseSwitcher } from './utils/database-switcher';
import { PromptService } from './services/prompt.service';
import { PromptController } from './controllers/prompt.controller';

import 'dotenv/config';
import { promptRoutes } from './routes/prompt.routes';
import { BenchmarkService } from './services/benchmark.service';
import { BenchmarkController } from './controllers/benchmark.controller';
import { benchmarkRoutes } from './routes/benchmark.route';
import { EvaluationService } from './services/evaluation.service';
import { EvaluationController } from './controllers/evaluation.controller';
import { evaluationRoutes } from './routes/evaluation.route';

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
    const dataSource = await dbSwitcher.getConnection();

    const dataSourceOptions = getDataSourceOptions();

    // Only run migrations in production or when synchronize is disabled
    if (
      process.env.NODE_ENV !== 'development' ||
      !dataSourceOptions.synchronize
    ) {
      await AppDataSource.runMigrations();
    }

    // サービスの初期化
    const promptService = new PromptService(dataSource);
    const benchmarkService = new BenchmarkService(dataSource);
    const evaluationService = new EvaluationService(dataSource);

    // コントローラーの初期化
    const promptController = new PromptController(promptService);
    const benchmarkController = new BenchmarkController(benchmarkService);
    const evaluationController = new EvaluationController(evaluationService);

    // ルート設定
    app.use('/api', promptRoutes(promptController));
    app.use('/api', benchmarkRoutes(benchmarkController));
    app.use('/api', evaluationRoutes(evaluationController));

    // ヘルスチェック
    app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        mode: config.getMode(),
        timestamp: new Date().toISOString(),
      });
    });

    const port = config.getApiConfig().port;
    const server = app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
      console.log(`Mode: ${config.getMode()}`);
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
