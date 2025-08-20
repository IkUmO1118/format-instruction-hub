import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Check,
} from 'typeorm';
import { StandalonePrompt } from './Prompt';
import { StandaloneBenchmarkDataset } from './BenchmarkDataset';

@Entity('users')
@Check(`"role" IN ('admin', 'user')`)
export class StandaloneUser {
  @PrimaryGeneratedColumn()
  'id': number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  'username': string;

  @Column({ type: 'varchar', length: 50, nullable: false })
  'role': 'admin' | 'user';

  @OneToMany(() => StandalonePrompt, (prompt) => prompt.createdBy)
  'prompts': StandalonePrompt[];

  @OneToMany(() => StandaloneBenchmarkDataset, (dataset) => dataset.createdBy)
  'benchmarkDatasets': StandaloneBenchmarkDataset[];
}
