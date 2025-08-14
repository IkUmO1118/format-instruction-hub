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
import { LlmModel } from './LlmModel';
import { Evaluation } from './Evaluation';

@Entity('prompts')
export class Prompt {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false })
  content!: string;

  @Column({ type: 'real', nullable: true })
  f1_score!: number | null;

  @Column({ name: 'model_id', nullable: false })
  modelId!: number;

  @Column({ name: 'created_by', nullable: false })
  createdById!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => LlmModel, model => model.prompts)
  @JoinColumn({ name: 'model_id' })
  model!: LlmModel;

  @ManyToOne(() => User, user => user.prompts)
  @JoinColumn({ name: 'created_by' })
  createdBy!: User;

  @OneToMany(() => Evaluation, evaluation => evaluation.prompt)
  evaluations!: Evaluation[];
}