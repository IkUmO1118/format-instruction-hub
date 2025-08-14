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
import { Prompt } from './Prompt';
import { Export } from './Export';
import { BenchmarkDataset } from './BenchmarkDataset';
import { Organization } from './Organization';

@Entity('users')
@Check(`"role" IN ('admin', 'general', 'corporate')`)
export class User {
  @PrimaryGeneratedColumn()
  'id': number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  'username': string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: false })
  'email': string;

  @Column({ type: 'varchar', length: 50, nullable: false })
  'role': 'admin' | 'general' | 'corporate';

  @Column({ name: 'organization_id', nullable: true })
  'organizationId': number | null;

  @CreateDateColumn()
  'created_at': Date;

  @UpdateDateColumn()
  'updated_at': Date;

  @ManyToOne(() => Organization, organization => organization.users, { nullable: true })
  @JoinColumn({ name: 'organization_id' })
  'organization': Organization | null;

  @OneToMany(() => Prompt, (prompt) => prompt.createdBy)
  'prompts': Prompt[];

  @OneToMany(() => Export, (exportRecord) => exportRecord.createdBy)
  'exports': Export[];

  @OneToMany(() => BenchmarkDataset, (dataset) => dataset.createdBy)
  'benchmarkDatasets': BenchmarkDataset[];
}
