import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { StandaloneLlmModel } from './LlmModel';
import { StandalonePrompt } from './Prompt';

@Entity('evaluations')
export class StandaloneEvaluation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('float')
  f1_score!: number;

  @Column({ default: true })
  is_latest!: boolean;

  @CreateDateColumn()
  evaluated_at!: Date;

  @Column({ name: 'model_id', nullable: false })
  modelId!: number;

  @Column({ name: 'prompt_id', nullable: false })
  promptId!: number;

  @ManyToOne(() => StandaloneLlmModel)
  @JoinColumn({ name: 'model_id' })
  model?: StandaloneLlmModel;

  @ManyToOne(() => StandalonePrompt)
  @JoinColumn({ name: 'prompt_id' })
  prompt?: StandalonePrompt;
}
