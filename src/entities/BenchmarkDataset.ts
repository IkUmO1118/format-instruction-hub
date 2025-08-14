import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './User';
import { Organization } from './Organization';
import { DatasetItem } from './DatasetItem';
import { Evaluation } from './Evaluation';

@Entity('benchmark_dataset')
export class BenchmarkDataset {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'created_by', nullable: false })
  createdById!: number;

  @Column({ name: 'organization_id', nullable: true })
  organizationId!: number | null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => User, user => user.benchmarkDatasets)
  @JoinColumn({ name: 'created_by' })
  createdBy!: User;

  @ManyToOne(() => Organization, organization => organization.benchmarkDatasets, { nullable: true })
  @JoinColumn({ name: 'organization_id' })
  organization!: Organization | null;

  @OneToMany(() => DatasetItem, item => item.dataset, { cascade: true })
  datasetItems!: DatasetItem[];

  @OneToMany(() => Evaluation, evaluation => evaluation.benchmarkDataset)
  evaluations!: Evaluation[];
}