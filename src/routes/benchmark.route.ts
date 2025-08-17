import { Router } from 'express';
import { BenchmarkController } from '../controllers/benchmark.controller';

export function benchmarkRoutes(controller: BenchmarkController): Router {
  const router = Router();

  router.post('/benchmarks', (req, res) =>
    controller.createBenchmark(req, res)
  );
  router.get('/benchmarks/:id', (req, res) =>
    controller.getBenchmark(req, res)
  );
  router.get('/benchmarks', (req, res) =>
    controller.getAllBenchmarks(req, res)
  );
  router.delete('/benchmarks/:id', (req, res) =>
    controller.deleteBenchmark(req, res)
  );

  return router;
}
