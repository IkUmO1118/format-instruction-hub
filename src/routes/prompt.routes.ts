import { Router } from 'express';
import { PromptController } from '../controllers/prompt.controller';

export function createPromptRoutes(controller: PromptController): Router {
  const router = Router();

  router.post('/prompts', (req, res) => controller.create(req, res));
  router.get('/prompts', (req, res) => controller.findAll(req, res));
  router.get('/prompts/:id', (req, res) => controller.findOne(req, res));
  router.put('/prompts/:id', (req, res) => controller.update(req, res));
  router.delete('/prompts/:id', (req, res) => controller.delete(req, res));

  return router;
}