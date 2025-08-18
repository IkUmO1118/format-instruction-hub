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
      const { promptId, modelId } = req.body;
      const result = await this.evaluationService.createEvaluation(
        promptId,
        modelId
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // DELETE /api/evaluations/:id
  async deleteEvaluation(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      await this.evaluationService.delete(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
