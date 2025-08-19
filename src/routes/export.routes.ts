import { Router } from 'express';
import { ExportController } from '../controllers/export.controller';
import { ExportService } from '../services/export.service';
import { AppDataSource } from '../config/database.config';
import { DataSource } from 'typeorm';

export function createExportRoutes(dataSource: DataSource): Router {
  const router = Router();
  const exportService = new ExportService(dataSource);
  const exportController = new ExportController(exportService);

  router.post('/', (req, res) => exportController.exportData(req, res));

  return router;
}
