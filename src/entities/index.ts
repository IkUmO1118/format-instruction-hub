import { BenchmarkDataset } from './saas/BenchmarkDataset';
import { Config } from './saas/Config';
import { Evaluation } from './saas/Evaluation';
import { Export } from './saas/Export';
import { LlmModel } from './saas/LlmModel';
import { Organization } from './saas/Organization';
import { Prompt } from './saas/Prompt';
import { User } from './saas/User';
import { StandaloneUser } from './standalone/User';
import { StandalonePrompt } from './standalone/Prompt';
import { StandaloneLlmModel } from './standalone/LlmModel';
import { StandaloneBenchmarkDataset } from './standalone/BenchmarkDataset';
import { StandaloneEvaluation } from './standalone/Evaluation';
import { StandaloneConfig } from './standalone/Config';

export function getAllEntities() {
  return [
    User,
    Prompt,
    LlmModel,
    BenchmarkDataset,
    Evaluation,
    Config,
    Export,
    Organization,
  ];
}

export function getStandaloneEntities() {
  return [
    StandaloneUser,
    StandalonePrompt,
    StandaloneLlmModel,
    StandaloneBenchmarkDataset,
    StandaloneEvaluation,
    StandaloneConfig,
  ];
}
