import { Router } from 'express';
import { PromptController } from '../controllers/prompt.controller';
import { AppDataSource } from '../config/database.config';
import { PromptService } from '../services/prompt.service';
import { DataSource } from 'typeorm';

export function createPromptRoutes(dataSource: DataSource): Router {
  const router = Router();
  const promptService = new PromptService(dataSource);
  const promptController = new PromptController(promptService);

  router.post('/', (req, res) =>
    promptController.createPrompt(req, res)
  );
  router.get('/', (req, res) =>
    promptController.getAllPrompts(req, res)
  );
  router.get('/:id', (req, res) =>
    promptController.getPrompt(req, res)
  );
  router.put('/:id', (req, res) =>
    promptController.updatePrompt(req, res)
  );
  router.delete('/:id', (req, res) =>
    promptController.deletePrompt(req, res)
  );

  return router;
}
