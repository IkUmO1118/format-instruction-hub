import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { LlmModel } from './LlmModel';
import { BenchmarkDataset } from './BenchmarkDataset';
import { Prompt } from './Prompt';

@Entity('evaluations')
export class Evaluation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('float')
  f1_score!: number;

  @Column({ default: true })
  is_latest!: boolean;

  @CreateDateColumn()
  evaluated_at!: Date;

  @Column({ name: 'model_id', nullable: false })
  modelId!: number;

  @Column({ name: 'benchmark_dataset_id', nullable: false })
  benchmarkDatasetId!: number;

  @Column({ name: 'prompt_id', nullable: false })
  promptId!: number;

  @ManyToOne(() => LlmModel)
  @JoinColumn({ name: 'model_id' })
  model!: LlmModel;

  @ManyToOne(() => BenchmarkDataset)
  @JoinColumn({ name: 'benchmark_dataset_id' })
  benchmarkDataset!: BenchmarkDataset;

  @ManyToOne(() => Prompt)
  @JoinColumn({ name: 'prompt_id' })
  prompt!: Prompt;
}