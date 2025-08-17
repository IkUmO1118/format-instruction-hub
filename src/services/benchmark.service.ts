import { Repository } from 'typeorm';
import { AppDataSource } from '../config/database.config';
import { BenchmarkDataset } from '../entities/BenchmarkDataset';

export class BenchmarkService {
  private benchmarkRepository: Repository<BenchmarkDataset>;

  constructor() {
    this.benchmarkRepository = AppDataSource.getRepository(BenchmarkDataset);
  }

  async create(data: {
    input_text: string;
    expected_schema: object;
    createdById: number;
    organizationId?: number;
  }) {
    const benchmark = this.benchmarkRepository.create({
      input_text: data.input_text,
      expected_schema: data.expected_schema,
      createdById: data.createdById,
      organizationId: data.organizationId || null,
    });

    const savedBenchmark = await this.benchmarkRepository.save(benchmark);
    return savedBenchmark.id;
  }

  async findById(id: string) {
    return await this.benchmarkRepository.findOne({
      where: { id: parseInt(id) },
    });
  }

  async findAll() {
    return await this.benchmarkRepository.find();
  }
}
