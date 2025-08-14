import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BenchmarkDataset } from './BenchmarkDataset';

@Entity('dataset_items')
export class DatasetItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'dataset_id', nullable: false })
  datasetId!: number;

  @Column({ type: 'text', nullable: false })
  input_text!: string;

  @Column({ type: 'text', nullable: false })
  expected_schema!: object;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => BenchmarkDataset, dataset => dataset.datasetItems, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dataset_id' })
  dataset!: BenchmarkDataset;
}