import { Router } from 'express';
import { EvaluationController } from '../controllers/evaluation.controller';

export function evaluationRoutes(controller: EvaluationController): Router {
  const router = Router();

  router.post('/evaluations', (req, res) =>
    controller.createEvaluation(req, res)
  );
  // router.get('/evaluations/prompt/:promptId', (req, res) =>
  //   controller.getEvaluationsByPrompt(req, res)
  // );
  // router.get('/evaluations/prompt/:promptId/latest', (req, res) =>
  //   controller.getLatestEvaluationByPrompt(req, res)
  // );

  return router;
}
