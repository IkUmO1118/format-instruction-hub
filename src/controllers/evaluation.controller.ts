import { Request, Response } from 'express';
import { EvaluationService } from '../services/evaluation.service';

export class EvaluationController {
  constructor(private evaluationService: EvaluationService) {}

  async getAllEvaluations(req: Request, res: Response): Promise<void> {
    try {
      const evaluations = await this.evaluationService.findAll();
      res.json(evaluations);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // POST /api/evaluations
  async createEvaluation(req: Request, res: Response): Promise<void> {
    try {
      const { promptId, modelId, benchmarkId } = req.body;
      const result = await this.evaluationService.createEvaluation(
        promptId,
        modelId,
        benchmarkId
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
