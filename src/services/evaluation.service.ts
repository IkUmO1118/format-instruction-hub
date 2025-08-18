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

  async findAll(): Promise<Evaluation[]> {
    try {
      return await this.evaluationRepo.find();
    } catch (error) {
      throw error;
    }
  }

  private async markPreviousEvaluationsAsOld(
    promptId: number,
    modelId: number,
    benchmarkDatasetId: number
  ): Promise<void> {
    try {
      await this.evaluationRepo.update(
        {
          promptId: promptId,
          modelId: modelId,
          benchmarkDatasetId: benchmarkDatasetId,
          is_latest: true,
        },
        { is_latest: false }
      );
    } catch (error) {
      throw error;
    }
  }

  async createEvaluation(
    promptId: number,
    modelId: number,
    benchmarkDatasetId: number
  ): Promise<Evaluation> {
    try {
      // 同じfilter条件でevaluation_is_latest=trueのデータが存在するかチェック
      const existingEvaluation = await this.evaluationRepo.findOne({
        where: {
          promptId: promptId,
          modelId: modelId,
          benchmarkDatasetId: benchmarkDatasetId,
          is_latest: true,
        },
      });

      if (existingEvaluation) {
        // 既存のevaluationのis_latestをfalseに更新
        await this.markPreviousEvaluationsAsOld(
          promptId,
          modelId,
          benchmarkDatasetId
        );
      }

      // プロンプト情報を取得（スコア生成用）
      const prompt = await this.promptRepo.findOne({
        where: { id: promptId },
        relations: ['benchmarkDataset'],
      });

      if (!prompt) {
        throw new Error('Prompt not found');
      }

      // 新しいevaluationを作成
      const evaluation = this.evaluationRepo.create({
        promptId: promptId,
        modelId: modelId,
        benchmarkDatasetId: benchmarkDatasetId,
        f1_score: this.generateMockScore(prompt.benchmarkDataset, prompt),
        is_latest: true,
      });

      return await this.evaluationRepo.save(evaluation);
    } catch (error) {
      throw error;
    }
  }

  private generateMockScore(datasetItem: any, prompt: Prompt): number {
    // 最終的なプロンプトを生成
    PlaceholderUtil.generateFinalPrompt(datasetItem, prompt);

    // 最終的なプロンプトはmockである為、一応生成する
    // ランダムな数値を生成
    return Math.round(Math.random() * 100) / 100;
  }
}
