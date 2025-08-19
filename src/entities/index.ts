import { BenchmarkDataset } from './BenchmarkDataset';
import { Config } from './Config';
import { Evaluation } from './Evaluation';
import { Export } from './Export';
import { ExportUser } from './ExportUser';
import { LlmModel } from './LlmModel';
import { Organization } from './Organization';
import { Prompt } from './Prompt';
import { User } from './User';

export function getAllEntities() {
  return [
    User,
    ExportUser,
    Prompt,
    LlmModel,
    BenchmarkDataset,
    Evaluation,
    Config,
    Export,
    Organization,
  ];
}

export function getExportEntities() {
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
