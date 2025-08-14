import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
} from 'typeorm';
import { User } from './User';

@Entity('exports')
@Check(`"format" IN ('SQLite', 'dump')`)
export class Export {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text', nullable: false })
  file_path!: string;

  @Column({ type: 'varchar', length: 50, nullable: false })
  format!: 'SQLite' | 'dump';

  @CreateDateColumn()
  created_at!: Date;

  @Column({ name: 'created_by', nullable: false })
  createdById!: number;

  @ManyToOne(() => User, user => user.exports)
  @JoinColumn({ name: 'created_by' })
  createdBy!: User;
}