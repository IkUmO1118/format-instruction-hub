import { Router } from 'express';
import { PromptController } from '../controllers/prompt.controller';

export function createPromptRoutes(controller: PromptController): Router {
  const router = Router();

  router.post('/prompts', (req, res) => controller.createPrompt(req, res));
  router.get('/prompts', (req, res) => controller.getAllPrompts(req, res));
  router.get('/prompts/:id', (req, res) => controller.getPrompt(req, res));
  router.put('/prompts/:id', (req, res) => controller.updatePrompt(req, res));
  router.delete('/prompts/:id', (req, res) =>
    controller.deletePrompt(req, res)
  );

  return router;
}
