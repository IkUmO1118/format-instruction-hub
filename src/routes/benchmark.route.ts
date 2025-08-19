import { Router } from 'express';
import { BenchmarkController } from '../controllers/benchmark.controller';
import { BenchmarkService } from '../services/benchmark.service';
import { DataSource } from 'typeorm';

export function createBenchmarkRoutes(dataSource: DataSource): Router {
  const router = Router();
  const benchmarkService = new BenchmarkService(dataSource);
  const benchmarkController = new BenchmarkController(benchmarkService);

  router.post('/', (req, res) =>
    benchmarkController.createBenchmark(req, res)
  );
  router.get('/:id', (req, res) =>
    benchmarkController.getBenchmark(req, res)
  );
  router.get('/', (req, res) =>
    benchmarkController.getAllBenchmarks(req, res)
  );
  router.delete('/:id', (req, res) =>
    benchmarkController.deleteBenchmark(req, res)
  );

  return router;
}
