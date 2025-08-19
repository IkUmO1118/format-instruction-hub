import { Router } from 'express';
import { EvaluationController } from '../controllers/evaluation.controller';
import { EvaluationService } from '../services/evaluation.service';
import { DataSource } from 'typeorm';

export function createEvaluationRoutes(dataSource: DataSource): Router {
  const router = Router();
  const evaluationService = new EvaluationService(dataSource);
  const evaluationController = new EvaluationController(evaluationService);

  router.get('/', (req, res) =>
    evaluationController.getAllEvaluations(req, res)
  );
  router.post('/', (req, res) =>
    evaluationController.createEvaluation(req, res)
  );
  router.delete('/:id', (req, res) =>
    evaluationController.deleteEvaluation(req, res)
  );
  return router;
}
