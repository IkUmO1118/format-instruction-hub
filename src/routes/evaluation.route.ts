import { Router } from 'express';
import { EvaluationController } from '../controllers/evaluation.controller';

export function evaluationRoutes(controller: EvaluationController): Router {
  const router = Router();

  router.get('/evaluations', (req, res) =>
    controller.getAllEvaluations(req, res)
  );
  router.post('/evaluations', (req, res) =>
    controller.createEvaluation(req, res)
  );
  return router;
}
