import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Prompt } from './Prompt';
import { Evaluation } from './Evaluation';

@Entity('llm_models')
export class LlmModel {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  name!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  version!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @OneToMany(() => Prompt, prompt => prompt.model)
  prompts!: Prompt[];

  @OneToMany(() => Evaluation, evaluation => evaluation.llmModel)
  evaluations!: Evaluation[];
}