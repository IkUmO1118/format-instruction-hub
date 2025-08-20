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
import { StandaloneUser } from './User';
import { StandaloneBenchmarkDataset } from './BenchmarkDataset';
import { StandaloneEvaluation } from './Evaluation';

@Entity('prompts')
export class StandalonePrompt {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false, name: 'format_instruction' })
  formatInstruction!: string;

  @Column({ name: 'created_by', nullable: false })
  createdById!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => StandaloneUser, (user) => user.prompts)
  @JoinColumn({ name: 'created_by' })
  createdBy!: StandaloneUser;

  @Column({ name: 'benchmark_dataset_id', nullable: false })
  benchmarkDatasetId!: number;

  @ManyToOne(() => StandaloneBenchmarkDataset, (dataset) => dataset.prompts, {
    nullable: false,
  })
  @JoinColumn({ name: 'benchmark_dataset_id' })
  benchmarkDataset!: StandaloneBenchmarkDataset;
  // 評価との関係
  @OneToMany(() => StandaloneEvaluation, (evaluation) => evaluation.prompt)
  evaluations!: StandaloneEvaluation[];

  // 仮想カラム：最新のF1スコア（クエリ時に計算）
  latest_f1_score?: number;

  // 仮想カラム：最新の評価
  latest_evaluation?: StandaloneEvaluation;
}
