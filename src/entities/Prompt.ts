import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  BeforeInsert,
} from 'typeorm';
import { User } from './User';
import { LlmModel } from './LlmModel';
import { BenchmarkDataset } from './BenchmarkDataset';

@Entity('prompts')
export class Prompt {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false, name: 'format_instruction' })
  formatInstruction!: string;

  @Column({ type: 'real', nullable: true })
  f1_score!: number | null;

  @BeforeInsert()
  setRandomF1Score() {
    this.f1_score = Math.round(Math.random() * 100) / 100;
  }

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
}
