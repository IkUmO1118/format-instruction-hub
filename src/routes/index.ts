import { Router } from 'express';
import { DataSource } from 'typeorm';
import { createExportRoutes } from './export.routes';
import { createImportRoutes } from './import.routes';
import { AppConfig } from '../config/app.config';
import { createPromptRoutes } from './prompt.routes';
import { createBenchmarkRoutes } from './benchmark.route';
import { createEvaluationRoutes } from './evaluation.route';

export function createRoutes(dataSource: DataSource): Router {
  const router = Router();
  const config = AppConfig.getInstance();
  const mode = config.getMode();

  // 共通ルート（Phase 2で実装済みのものを想定）
  router.use('/prompts', createPromptRoutes(dataSource));
  router.use('/benchmarks', createBenchmarkRoutes(dataSource));
  router.use('/evaluations', createEvaluationRoutes(dataSource));

  // Export機能（SaaS版のみ）
  if (mode === 'saas') {
    router.use('/export', createExportRoutes(dataSource));
  }

  // Import機能（スタンドアロン版のみ）
  if (mode === 'standalone') {
    router.use('/initialize', createImportRoutes(dataSource));
  }

  return router;
}
