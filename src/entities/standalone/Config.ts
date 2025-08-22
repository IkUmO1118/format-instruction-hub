import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Check,
} from 'typeorm';

@Entity('configs')
@Check(`"mode" IN ('SaaS', 'Standalone')`)
export class StandaloneConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 50, nullable: false })
  mode!: 'SaaS' | 'Standalone';

  @Column({ type: 'text', nullable: false })
  settings_json!: object;

  @CreateDateColumn()
  created_at!: Date;
}
