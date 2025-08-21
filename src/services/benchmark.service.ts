import { DataSource, Repository } from 'typeorm';
import { BenchmarkDataset } from '../entities/saas/BenchmarkDataset';
import { StandaloneBenchmarkDataset } from '../entities/standalone/BenchmarkDataset';
import { AppConfig } from '../config/app.config';

export class BenchmarkService {
  private benchmarkRepo: Repository<BenchmarkDataset | StandaloneBenchmarkDataset>;
  private isStandalone: boolean;

  constructor(dataSource: DataSource) {
    const config = AppConfig.getInstance();
    this.isStandalone = config.getMode() === 'standalone';
    
    if (this.isStandalone) {
      this.benchmarkRepo = dataSource.getRepository(StandaloneBenchmarkDataset);
    } else {
      this.benchmarkRepo = dataSource.getRepository(BenchmarkDataset);
    }
  }

  async create(data: {
    input_text: string;
    expected_schema: object;
    createdById: number;
    organizationId?: number;
  }): Promise<BenchmarkDataset | StandaloneBenchmarkDataset> {
    try {
      const benchmark = this.benchmarkRepo.create({
        input_text: data.input_text,
        expected_schema: data.expected_schema,
        createdById: data.createdById,
        organizationId: data.organizationId || null,
      });

      return await this.benchmarkRepo.save(benchmark);
    } catch (error) {
      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.benchmarkRepo.delete(id);
    } catch (error) {
      throw error;
    }
  }

  async findById(id: number): Promise<BenchmarkDataset | StandaloneBenchmarkDataset | null> {
    try {
      return await this.benchmarkRepo.findOne({
        where: { id },
      });
    } catch (error) {
      throw error;
    }
  }

  async findAll(): Promise<(BenchmarkDataset | StandaloneBenchmarkDataset)[]> {
    try {
      return await this.benchmarkRepo.find();
    } catch (error) {
      throw error;
    }
  }
}
