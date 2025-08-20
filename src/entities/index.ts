import { BenchmarkDataset } from './BenchmarkDataset';
import { Config } from './Config';
import { Evaluation } from './Evaluation';
import { Export } from './Export';
import { LlmModel } from './LlmModel';
import { Organization } from './Organization';
import { Prompt } from './Prompt';
import { User } from './User';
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
