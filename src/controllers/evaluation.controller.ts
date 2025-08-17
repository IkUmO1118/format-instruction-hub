import { Request, Response } from 'express';
import { EvaluationService } from '../services/evaluation.service';

export class EvaluationController {
  constructor(private evaluationService: EvaluationService) {}

  // POST /api/evaluations
  async createEvaluation(req: Request, res: Response): Promise<void> {
    try {
      const { promptId, modelId } = req.body;
      const result = await this.evaluationService.evaluatePrompt(
        promptId,
        modelId
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // GET /api/evaluations/prompt/:promptId
  // async getEvaluationsByPrompt(req: Request, res: Response): Promise<void> {
  //   try {
  //     const promptId = Number(req.params.promptId);
  //     const result = await this.evaluationService.findByPromptId(promptId);
  //     res.json(result);
  //   } catch (error) {
  //     res.status(500).json({ error: 'Internal server error' });
  //   }
  // }

  // GET /api/evaluations/prompt/:promptId/latest
  // async getLatestEvaluationByPrompt(req: Request, res: Response): Promise<void> {
  //   try {
  //     const promptId = Number(req.params.promptId);
  //     const result = await this.evaluationService.findLatestByPromptId(promptId);
  //     if (!result) {
  //       res.status(404).json({ error: 'Not found' });
  //       return;
  //     }
  //     res.json(result);
  //   } catch (error) {
  //     res.status(500).json({ error: 'Internal server error' });
  //   }
  // }
}
