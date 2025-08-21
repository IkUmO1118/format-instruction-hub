import { DataSource, Repository } from 'typeorm';
import { Evaluation } from '../entities/saas/Evaluation';
import { StandaloneEvaluation } from '../entities/standalone/Evaluation';
import { AppConfig } from '../config/app.config';

export class EvaluationService {
  private evaluationRepo: Repository<Evaluation | StandaloneEvaluation>;
  private isStandalone: boolean;

  constructor(dataSource: DataSource) {
    const config = AppConfig.getInstance();
    this.isStandalone = config.getMode() === 'standalone';
    
    if (this.isStandalone) {
      this.evaluationRepo = dataSource.getRepository(StandaloneEvaluation);
    } else {
      this.evaluationRepo = dataSource.getRepository(Evaluation);
    }
  }

  async findAll(): Promise<(Evaluation | StandaloneEvaluation)[]> {
    try {
      return await this.evaluationRepo.find();
    } catch (error) {
      throw error;
    }
  }

  private async markPreviousEvaluationsAsOld(
    promptId: number,
    modelId: number
  ): Promise<void> {
    try {
      await this.evaluationRepo.update(
        {
          promptId: promptId,
          modelId: modelId,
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
    modelId: number
  ): Promise<Evaluation | StandaloneEvaluation> {
    try {
      // 同じfilter条件でevaluation_is_latest=trueのデータが存在するかチェック
      const existingEvaluation = await this.evaluationRepo.findOne({
        where: {
          promptId: promptId,
          modelId: modelId,
          is_latest: true,
        },
      });

      if (existingEvaluation) {
        // 既存のevaluationのis_latestをfalseに更新
        await this.markPreviousEvaluationsAsOld(promptId, modelId);
      }

      // 新しいevaluationを作成
      const evaluation = this.evaluationRepo.create({
        promptId: promptId,
        modelId: modelId,
        f1_score: this.generateMockScore(),
        is_latest: true,
      });

      return await this.evaluationRepo.save(evaluation);
    } catch (error) {
      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.evaluationRepo.delete(id);
    } catch (error) {
      throw error;
    }
  }

  private generateMockScore(): number {
    // ランダムな数値を生成
    return Math.round(Math.random() * 100) / 100;
  }
}
