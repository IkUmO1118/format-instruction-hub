import { DataSource, Repository } from 'typeorm';
import { Prompt } from '../entities/saas/Prompt';
import { StandalonePrompt } from '../entities/standalone/Prompt';
import { AppConfig } from '../config/app.config';

export class PromptService {
  private promptRepo: Repository<Prompt | StandalonePrompt>;
  private isStandalone: boolean;

  constructor(dataSource: DataSource) {
    const config = AppConfig.getInstance();
    this.isStandalone = config.getMode() === 'standalone';

    if (this.isStandalone) {
      this.promptRepo = dataSource.getRepository(StandalonePrompt);
    } else {
      this.promptRepo = dataSource.getRepository(Prompt);
    }
  }

  async create(data: {
    title: string;
    formatInstruction: string;
    createdById: number;
    benchmarkDatasetId: number;
  }): Promise<Prompt | StandalonePrompt> {
    try {
      const prompt = this.promptRepo.create({
        title: data.title,
        formatInstruction: data.formatInstruction,
        createdById: data.createdById,
        benchmarkDatasetId: data.benchmarkDatasetId,
      });
      return await this.promptRepo.save(prompt);
    } catch (error) {
      throw error;
    }
  }

  async findById(id: number): Promise<Prompt | StandalonePrompt | null> {
    try {
      return await this.promptRepo.findOne({
        where: { id },
        relations: ['createdBy', 'benchmarkDataset'],
      });
    } catch (error) {
      throw error;
    }
  }

  async update(
    id: number,
    data: Partial<Prompt | StandalonePrompt>
  ): Promise<Prompt | StandalonePrompt> {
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
  }): Promise<{
    data: (Prompt | StandalonePrompt)[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const page = options.page || 1;
      const limit = options.limit || 10;
      const skip = (page - 1) * limit;
      const sortBy = options.sort_by || 'created_at';
      const order = options.order || 'DESC';
      const modelId = options.modelId || 1;

      const queryBuilder = this.promptRepo
        .createQueryBuilder('prompt')
        .leftJoinAndSelect('prompt.createdBy', 'createdBy')
        .leftJoinAndSelect('prompt.benchmarkDataset', 'benchmarkDataset')
        .innerJoinAndSelect(
          'prompt.evaluations',
          'eval',
          'eval.is_latest = :isLatest AND eval.modelId = :modelId',
          { isLatest: true, modelId }
        );

      // ソート設定
      if (sortBy === 'f1_score') {
        // NULL値を最後に配置
        queryBuilder.orderBy('eval.f1_score', order, 'NULLS LAST');
      } else {
        queryBuilder.orderBy('prompt.created_at', order);
      }

      queryBuilder.skip(skip).take(limit);

      const [items, total] = await queryBuilder.getManyAndCount();

      // 結果を処理してpromptIdとF1スコアを設定
      const processedItems = items.map((prompt) => {
        if (prompt.evaluations && prompt.evaluations.length > 0) {
          prompt.latest_f1_score = prompt.evaluations[0].f1_score;
          prompt.latest_evaluation = prompt.evaluations[0];
        }
        return prompt;
      });

      return { data: processedItems, total, page, limit };
    } catch (error) {
      throw error;
    }
  }
}
