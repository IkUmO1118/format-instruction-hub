import { Request, Response } from 'express';
import { PromptService } from '../services/prompt.service';

export class PromptController {
  constructor(private promptService: PromptService) {}

  // POST /api/prompts
  async createPrompt(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.promptService.create(req.body);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // GET /api/prompts/:id
  async getPrompt(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const result = await this.promptService.findById(id);
      if (!result) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // PUT /api/prompts/:id
  async updatePrompt(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const result = await this.promptService.update(id, req.body);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // DELETE /api/prompts/:id
  async deletePrompt(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      await this.promptService.delete(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // GET /api/prompts
  async getAllPrompts(req: Request, res: Response): Promise<void> {
    try {
      const options = {
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 20,
        modelId: req.query.modelId ? Number(req.query.modelId) : undefined,
        sort_by: req.query.sort_by as 'created_at' | 'f1_score',
        order: (req.query.order as 'ASC' | 'DESC') || 'DESC',
      };
      const result = await this.promptService.findAll(options);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
