import { DataSource, Repository } from 'typeorm';
import { Evaluation } from '../entities/Evaluation';
import { Prompt } from '../entities/Prompt';
import { PlaceholderUtil } from '../utils/placeholder.util';

export class EvaluationService {
  private evaluationRepo: Repository<Evaluation>;
  private promptRepo: Repository<Prompt>;

  constructor(dataSource: DataSource) {
    this.evaluationRepo = dataSource.getRepository(Evaluation);
    this.promptRepo = dataSource.getRepository(Prompt);
  }

  async evaluatePrompt(
    promptId: number,
    modelId?: number
  ): Promise<Evaluation> {
    try {
      // 1. 以前の評価のis_latestをfalseに
      await this.markPreviousEvaluationsAsOld(promptId);

      // プロンプト情報を取得
      const prompt = await this.promptRepo.findOne({
        where: { id: promptId },
        relations: ['benchmarkDataset'],
      });

      if (!prompt) {
        throw new Error('Prompt not found');
      }

      // 2. 新しい評価を作成
      const evaluation = this.evaluationRepo.create({
        promptId: promptId,
        modelId: modelId || prompt.modelId,
        benchmarkDatasetId: prompt.benchmarkDatasetId,
        f1_score: this.generateMockScore(prompt.benchmarkDataset, prompt),
        is_latest: true,
      });

      return await this.evaluationRepo.save(evaluation);
    } catch (error) {
      throw error;
    }
  }

  private async markPreviousEvaluationsAsOld(promptId: number): Promise<void> {
    try {
      await this.evaluationRepo.update(
        { promptId: promptId, is_latest: true },
        { is_latest: false }
      );
    } catch (error) {
      throw error;
    }
  }

  private generateMockScore(datasetItem: any, prompt: Prompt): number {
    // 最終的なプロンプトを生成
    const finalPrompt = PlaceholderUtil.generateFinalPrompt(
      datasetItem,
      prompt
    );

    // 最終的なプロンプトはmockである為、一応生成する
    // ランダムな数値を生成
    return Math.round(Math.random() * 100) / 100;
  }

  // プロンプト一覧取得時は最新評価のみJOIN
  async getPromptsWithLatestScore(): Promise<Prompt[]> {
    try {
      return await this.promptRepo
        .createQueryBuilder('prompt')
        .leftJoinAndSelect(
          'prompt.evaluations',
          'eval',
          'eval.is_latest = true'
        )
        .leftJoinAndSelect('prompt.model', 'model')
        .leftJoinAndSelect('prompt.createdBy', 'createdBy')
        .leftJoinAndSelect('prompt.benchmarkDataset', 'benchmarkDataset')
        .orderBy('eval.f1_score', 'DESC')
        .getMany();
    } catch (error) {
      throw error;
    }
  }

  async findByPromptId(promptId: number): Promise<Evaluation[]> {
    try {
      return await this.evaluationRepo.find({
        where: { promptId },
        relations: ['model', 'benchmarkDataset'],
        order: { evaluated_at: 'DESC' },
      });
    } catch (error) {
      throw error;
    }
  }

  async findLatestByPromptId(promptId: number): Promise<Evaluation | null> {
    try {
      return await this.evaluationRepo.findOne({
        where: { promptId, is_latest: true },
        relations: ['model', 'benchmarkDataset'],
      });
    } catch (error) {
      throw error;
    }
  }
}
