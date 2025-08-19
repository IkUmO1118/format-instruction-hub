import { Router } from 'express';
import { DataSource } from 'typeorm';
import {
  ImportController,
  uploadMiddleware,
} from '../controllers/import.controller';
import { ImportService } from '../services/import.service';

export function createImportRoutes(dataSource: DataSource): Router {
  const router = Router();
  const importService = new ImportService(dataSource);
  const importController = new ImportController(importService);

  router.post('/initialize', uploadMiddleware, (req, res) =>
    importController.initializeDatabase(req, res)
  );

  return router;
}
