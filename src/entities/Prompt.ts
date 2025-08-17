import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from './User';
import { LlmModel } from './LlmModel';
import { BenchmarkDataset } from './BenchmarkDataset';
import { Evaluation } from './Evaluation';

@Entity('prompts')
export class Prompt {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false, name: 'format_instruction' })
  formatInstruction!: string;

  @Column({ name: 'model_id', nullable: false })
  modelId!: number;

  @Column({ name: 'created_by', nullable: false })
  createdById!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => LlmModel, (model) => model.prompts)
  @JoinColumn({ name: 'model_id' })
  model!: LlmModel;

  @ManyToOne(() => User, (user) => user.prompts)
  @JoinColumn({ name: 'created_by' })
  createdBy!: User;

  @Column({ name: 'benchmark_dataset_id', nullable: false })
  benchmarkDatasetId!: number;

  @ManyToOne(() => BenchmarkDataset, (dataset) => dataset.prompts, {
    nullable: false,
  })
  @JoinColumn({ name: 'benchmark_dataset_id' })
  benchmarkDataset!: BenchmarkDataset;

  // 評価との関係
  @OneToMany(() => Evaluation, evaluation => evaluation.prompt)
  evaluations!: Evaluation[];

  // 仮想カラム：最新のF1スコア（クエリ時に計算）
  latest_f1_score?: number;

  // 仮想カラム：最新の評価
  latest_evaluation?: Evaluation;
}
