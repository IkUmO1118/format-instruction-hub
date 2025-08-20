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
import { StandalonePrompt } from './Prompt';
import { StandaloneUser } from './User';

@Entity('benchmark_datasets')
export class StandaloneBenchmarkDataset {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text', nullable: false })
  input_text!: string;

  @Column({ type: 'text', nullable: false })
  expected_schema!: object;

  @Column({ name: 'created_by', nullable: false })
  createdById!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => StandaloneUser, (user) => user.benchmarkDatasets)
  @JoinColumn({ name: 'created_by' })
  createdBy!: StandaloneUser;

  @OneToMany(() => StandalonePrompt, (prompt) => prompt.benchmarkDataset)
  prompts!: StandalonePrompt[];
}
