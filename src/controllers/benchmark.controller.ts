import { Request, Response } from 'express';
import { BenchmarkService } from '../services/benchmark.service';

export class BenchmarkController {
  constructor(private benchmarkService: BenchmarkService) {}

  // POST /api/benchmark
  async createBenchmark(req: Request, res: Response) {
    try {
      const { input_text, expected_schema, createdById, organizationId } =
        req.body;

      const result = await this.benchmarkService.create({
        input_text,
        expected_schema,
        createdById,
        organizationId,
      });

      res.json(result);
    } catch (error) {
      return res.status(500).json({
        error: 'Internal server error',
      });
    }
  }

  // GET /api/benchmarks/:id
  async getBenchmark(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const result = await this.benchmarkService.findById(id);
      if (!result) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // DELETE /api/benchmarks/:id
  async deleteBenchmark(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      await this.benchmarkService.delete(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // GET /api/benchmarks
  async getAllBenchmarks(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.benchmarkService.findAll();
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
