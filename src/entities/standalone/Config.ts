import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Check,
} from 'typeorm';

@Entity('configs')
@Check(`"mode" IN ('SaaS', 'Standalone')`)
@Check(`"id" = 1`)
export class StandaloneConfig {
  @PrimaryColumn({ default: 1 })
  id!: number;

  @Column({ type: 'varchar', length: 50, nullable: false })
  mode!: 'SaaS' | 'Standalone';

  @Column({ type: 'text', nullable: false })
  settings_json!: object;

  @CreateDateColumn()
  created_at!: Date;
}