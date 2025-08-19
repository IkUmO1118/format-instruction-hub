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
@Check(`"role" IN ('admin', 'user')`)
export class ExportUser {
  @PrimaryGeneratedColumn()
  'id': number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  'username': string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  'email': string | null;

  @Column({ type: 'varchar', length: 50, nullable: false })
  'role': 'admin' | 'user';

  @Column({ name: 'organization_id', nullable: true })
  'organizationId': number | null;

  @ManyToOne(() => Organization, (organization) => organization.users, {
    nullable: true,
  })
  @JoinColumn({ name: 'organization_id' })
  'organization': Organization | null;

  @OneToMany(() => Prompt, (prompt) => prompt.createdBy)
  'prompts': Prompt[];

  @OneToMany(() => Export, (exportRecord) => exportRecord.createdBy)
  'exports': Export[];

  @OneToMany(() => BenchmarkDataset, (dataset) => dataset.createdBy)
  'benchmarkDatasets': BenchmarkDataset[];
}
