import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Prompt } from './Prompt';
import { BenchmarkDataset } from './BenchmarkDataset';
import { LlmModel } from './LlmModel';

@Entity('evaluations')
export class Evaluation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'prompt_id', nullable: false })
  promptId!: number;

  @Column({ name: 'benchmark_dataset_id', nullable: false })
  benchmarkDatasetId!: number;

  @Column({ name: 'llm_model_id', nullable: false })
  llmModelId!: number;

  @Column({ type: 'real', nullable: true })
  score!: number | null;

  @Column({ type: 'text', nullable: true })
  result_details!: object | null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => Prompt, prompt => prompt.evaluations)
  @JoinColumn({ name: 'prompt_id' })
  prompt!: Prompt;

  @ManyToOne(() => BenchmarkDataset, dataset => dataset.evaluations)
  @JoinColumn({ name: 'benchmark_dataset_id' })
  benchmarkDataset!: BenchmarkDataset;

  @ManyToOne(() => LlmModel, model => model.evaluations)
  @JoinColumn({ name: 'llm_model_id' })
  llmModel!: LlmModel;
}