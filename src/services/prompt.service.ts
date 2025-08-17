import { DataSource, Repository } from 'typeorm';
import { Prompt } from '../entities/Prompt';

export class PromptService {
  private promptRepo: Repository<Prompt>;

  constructor(dataSource: DataSource) {
    this.promptRepo = dataSource.getRepository(Prompt);
  }

  async create(data: {
    title: string;
    formatInstruction: string;
    modelId: number;
    createdById: number;
    benchmarkDatasetId: number;
  }): Promise<Prompt> {
    try {
      const prompt = this.promptRepo.create({
        title: data.title,
        formatInstruction: data.formatInstruction,
        modelId: data.modelId,
        createdById: data.createdById,
        benchmarkDatasetId: data.benchmarkDatasetId,
      });
      return await this.promptRepo.save(prompt);
    } catch (error) {
      throw error;
    }
  }

  async findById(id: number): Promise<Prompt | null> {
    try {
      return await this.promptRepo.findOne({
        where: { id },
        relations: ['model', 'createdBy', 'benchmarkDataset'],
      });
    } catch (error) {
      throw error;
    }
  }

  async update(id: number, data: Partial<Prompt>): Promise<Prompt> {
    try {
      await this.promptRepo.update(id, data);
      const updated = await this.findById(id);
      if (!updated) {
        throw new Error('Prompt not found');
      }
      return updated;
    } catch (error) {
      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.promptRepo.delete(id);
    } catch (error) {
      throw error;
    }
  }

  async findAll(options: {
    page?: number;
    limit?: number;
    modelId?: number;
    sort_by?: 'created_at' | 'f1_score';
    order?: 'ASC' | 'DESC';
  }): Promise<{ items: Prompt[]; total: number; page: number; limit: number }> {
    try {
      const page = options.page || 1;
      const limit = options.limit || 10;
      const skip = (page - 1) * limit;
      const sortBy = options.sort_by || 'created_at';
      const order = options.order || 'DESC';

      const queryBuilder = this.promptRepo
        .createQueryBuilder('prompt')
        .leftJoinAndSelect('prompt.model', 'model')
        .leftJoinAndSelect('prompt.createdBy', 'createdBy')
        .leftJoinAndSelect('prompt.benchmarkDataset', 'benchmarkDataset');

      if (options.modelId) {
        queryBuilder.where('prompt.modelId = :modelId', {
          modelId: options.modelId,
        });
      }

      queryBuilder.orderBy(`prompt.${sortBy}`, order).skip(skip).take(limit);

      const [items, total] = await queryBuilder.getManyAndCount();

      return { items, total, page, limit };
    } catch (error) {
      throw error;
    }
  }
}
