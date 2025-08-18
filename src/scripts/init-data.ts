import { DataSource } from 'typeorm';
import { getDataSourceOptions } from '../config/database.config';
import { User } from '../entities/User';
import { LlmModel } from '../entities/LlmModel';
import { Config } from '../entities/Config';
import { Export } from '../entities/Export';
import { Organization } from '../entities/Organization';
import { BenchmarkDataset } from '../entities/BenchmarkDataset';
import { Prompt } from '../entities/Prompt';
import { Evaluation } from '../entities/Evaluation';

async function insertUsers(dataSource: DataSource): Promise<User[]> {
  const userRepository = dataSource.getRepository(User);

  const users = [
    {
      username: 'admin_user',
      email: 'admin@example.com',
      role: 'admin' as const,
      organizationId: null,
    },
    {
      username: 'test_user',
      email: 'user@example.com',
      role: 'user' as const,
      organizationId: null,
    },
  ];

  const insertedUsers: User[] = [];

  for (const userData of users) {
    let existingUser = await userRepository.findOne({
      where: { email: userData.email },
    });
    if (!existingUser) {
      const user = userRepository.create(userData);
      existingUser = await userRepository.save(user);
    }
    insertedUsers.push(existingUser);
  }

  return insertedUsers;
}

async function insertLlmModels(dataSource: DataSource): Promise<LlmModel[]> {
  const modelRepository = dataSource.getRepository(LlmModel);

  const models = [
    {
      name: 'GPT',
      version: 'gpt-4-turbo',
      description: 'OpenAI GPT-4 Turbo model',
    },
    {
      name: 'Claude',
      version: 'claude-3-opus',
      description: 'Anthropic Claude 3 Opus model',
    },
    {
      name: 'Gemini',
      version: 'gemini-pro-2.5',
      description: 'Google Gemini Pro model',
    },
  ];

  const insertedModels: LlmModel[] = [];

  for (const modelData of models) {
    let existingModel = await modelRepository.findOne({
      where: { name: modelData.name, version: modelData.version },
    });
    if (!existingModel) {
      const model = modelRepository.create(modelData);
      existingModel = await modelRepository.save(model);
    }
    insertedModels.push(existingModel);
  }

  return insertedModels;
}

async function insertConfigs(dataSource: DataSource): Promise<void> {
  const configRepository = dataSource.getRepository(Config);

  const configs = [
    {
      mode: 'SaaS' as const,
      settings_json: {
        maxUsers: 1000,
        features: ['api_access', 'export', 'analytics'],
        rateLimit: 100,
      },
    },
    {
      mode: 'Standalone' as const,
      settings_json: {
        maxUsers: 10,
        features: ['basic_export'],
        rateLimit: 50,
      },
    },
  ];

  for (const configData of configs) {
    const existingConfig = await configRepository.findOne({
      where: { mode: configData.mode },
    });
    if (!existingConfig) {
      const config = configRepository.create(configData);
      await configRepository.save(config);
    }
  }
}

async function insertExports(
  dataSource: DataSource,
  users: User[]
): Promise<void> {
  const exportRepository = dataSource.getRepository(Export);

  const adminUser = users.find((user) => user.role === 'admin');
  if (!adminUser) return;

  const exports = [
    {
      file_path: '/exports/sample_export_1.sqlite',
      format: 'SQLite' as const,
      createdById: adminUser.id,
    },
    {
      file_path: '/exports/sample_export_2.dump',
      format: 'dump' as const,
      createdById: adminUser.id,
    },
  ];

  for (const exportData of exports) {
    const existingExport = await exportRepository.findOne({
      where: { file_path: exportData.file_path },
    });
    if (!existingExport) {
      const exportRecord = exportRepository.create(exportData);
      await exportRepository.save(exportRecord);
    }
  }
}

async function insertOrganizations(
  dataSource: DataSource,
  users: User[]
): Promise<Organization[]> {
  const organizationRepository = dataSource.getRepository(Organization);
  const userRepository = dataSource.getRepository(User);

  const organizations = [
    {
      name: 'Sample Corp',
      description: 'A sample organization for testing purposes',
    },
    {
      name: 'Tech Solutions Inc',
      description: 'Technology solutions provider',
    },
  ];

  const insertedOrganizations: Organization[] = [];

  for (const orgData of organizations) {
    let existingOrg = await organizationRepository.findOne({
      where: { name: orgData.name },
    });
    if (!existingOrg) {
      const organization = organizationRepository.create(orgData);
      existingOrg = await organizationRepository.save(organization);
    }
    insertedOrganizations.push(existingOrg);
  }

  const sampleOrg = insertedOrganizations.find(
    (org) => org.name === 'Sample Corp'
  );
  const testUser = users.find((user) => user.role === 'user');

  if (sampleOrg && testUser && !testUser.organizationId) {
    testUser.organizationId = sampleOrg.id;
    await userRepository.save(testUser);
  }

  return insertedOrganizations;
}

async function insertBenchmarkDatasets(
  dataSource: DataSource,
  users: User[],
  organizations: Organization[]
): Promise<BenchmarkDataset[]> {
  const datasetRepository = dataSource.getRepository(BenchmarkDataset);

  const adminUser = users.find((user) => user.role === 'admin');
  const testUser = users.find((user) => user.role === 'user');
  const sampleOrg = organizations.find((org) => org.name === 'Sample Corp');

  if (!adminUser || !testUser || !sampleOrg) return [];

  const datasets = [
    {
      input_text:
        '以下の映画情報を整理し、指定されたJSONスキーマで出力してください。映画: 「千と千尋の神隠し」は2001年に公開された宮崎駿監督のアニメーション映画です。 主人公は荻野千尋。 声優は柊瑠美。 興行収入は約316億円で、日本映画史上1位の記録を持ちます。${formatInstruction}',
      expected_schema: {
        title: 'string',
        director: 'string',
        year: 'number',
        genre: 'string',
        cast: [
          {
            character: 'string',
            actor: 'string',
          },
        ],
        box_office: {
          amount: 'number',
          currency: 'string',
          ranking: 'string',
        },
        production_company: 'string',
        runtime: 'number',
      },
      createdById: adminUser.id,
      organizationId: sampleOrg.id,
    },
    {
      input_text:
        '以下の映画情報を整理し、指定されたJSONスキーマで出力してください。映画: 「シン・ゴジラ」は2016年に公開された庵野秀明総監督の特撮映画です。 主人公は矢口蘭堂。 声優ではなく俳優は長谷川博己。 興行収入は約82.5億円で、邦画実写としては高水準の成績です。${formatInstruction}',
      expected_schema: {
        title: 'string',
        director: 'string',
        year: 'number',
        genre: 'string',
        cast: [
          {
            character: 'string',
            actor: 'string',
          },
        ],
        box_office: {
          amount: 'number',
          currency: 'string',
          ranking: 'string',
        },
        production_company: 'string',
        runtime: 'number',
      },
      createdById: testUser.id,
      organizationId: null,
    },
  ];

  const insertedDatasets: BenchmarkDataset[] = [];

  for (const datasetData of datasets) {
    let existingDataset = await datasetRepository.findOne({
      where: {
        input_text: datasetData.input_text,
        createdById: datasetData.createdById,
      },
    });
    if (!existingDataset) {
      const dataset = datasetRepository.create(datasetData);
      existingDataset = await datasetRepository.save(dataset);
    }
    insertedDatasets.push(existingDataset);
  }

  return insertedDatasets;
}

async function insertPrompts(
  dataSource: DataSource,
  users: User[],
  models: LlmModel[],
  benchmarkDatasets: BenchmarkDataset[]
): Promise<void> {
  const promptRepository = dataSource.getRepository(Prompt);

  const adminUser = users.find((user) => user.role === 'admin');
  const gpt4Model = models.find((model) => model.name === 'GPT');
  const claudeModel = models.find((model) => model.name === 'Claude');
  const benchmark_data1 = benchmarkDatasets.find((dataset) =>
    dataset.input_text.includes('千と千尋の神隠し')
  );
  const benchmark_data2 = benchmarkDatasets.find((dataset) =>
    dataset.input_text.includes('シン・ゴジラ')
  );

  if (
    !adminUser ||
    !gpt4Model ||
    !claudeModel ||
    !benchmark_data1 ||
    !benchmark_data2
  )
    return;

  const prompts = [
    {
      title: 'JSON Schema Validation Dataset(千と千尋の神隠し)',
      formatInstruction:
        '# 出力形式以下のJSONスキーマで出力してください。バックスラッシュ(```json)等で囲むことは禁止されています。JSONスキーマとして解釈可能なPlain Textを出力してください。{"title": "string","director": "string","year": "number","genre": "string","cast": [{"character": "string","actor": "string"}],"box_office": {"amount": "number","currency": "string","ranking": "string"},"production_company": "string","runtime": "number (minutes)"}',
      modelId: gpt4Model.id,
      createdById: adminUser.id,
      benchmarkDatasetId: benchmark_data1.id,
    },
    {
      title: 'Text Sentiment Analysis',
      formatInstruction:
        '# 出力形式以下のJSONスキーマで出力してください。バックスラッシュ(```json)等で囲むことは禁止されています。JSONスキーマとして解釈可能なPlain Textを出力してください。{"title": "string","director": "string","year": "number","genre": "string","cast": [{"character": "string","actor": "string"}],"box_office": {"amount": "number","currency": "string","ranking": "string"},"production_company": "string","runtime": "number (minutes)"}',
      modelId: claudeModel.id,
      createdById: adminUser.id,
      benchmarkDatasetId: benchmark_data2.id,
    },
    {
      title: 'Advanced Schema Validator',
      formatInstruction:
        '# 出力形式以下のJSONスキーマで出力してください。バックスラッシュ(```json)等で囲むことは禁止されています。JSONスキーマとして解釈可能なPlain Textを出力してください。{"title": "string","director": "string","year": "number","genre": "string","cast": [{"character": "string","actor": "string"}],"box_office": {"amount": "number","currency": "string","ranking": "string"},"production_company": "string","runtime": "number (minutes)"}',
      modelId: gpt4Model.id,
      createdById: adminUser.id,
      benchmarkDatasetId: benchmark_data1.id,
    },
  ];

  for (const promptData of prompts) {
    const existingPrompt = await promptRepository.findOne({
      where: { title: promptData.title },
    });
    if (!existingPrompt) {
      const prompt = promptRepository.create(promptData);
      await promptRepository.save(prompt);
    }
  }
}

async function insertEvaluations(
  dataSource: DataSource,
  models: LlmModel[],
  benchmarkDatasets: BenchmarkDataset[],
  prompts: Prompt[]
): Promise<void> {
  const evaluationRepository = dataSource.getRepository(Evaluation);

  const gpt4Model = models.find((model) => model.name === 'GPT');
  const claudeModel = models.find((model) => model.name === 'Claude');
  const geminiModel = models.find((model) => model.name === 'Gemini');

  const benchmark_data1 = benchmarkDatasets.find((dataset) =>
    dataset.input_text.includes('千と千尋の神隠し')
  );
  const benchmark_data2 = benchmarkDatasets.find((dataset) =>
    dataset.input_text.includes('シン・ゴジラ')
  );

  const prompt1 = prompts.find((prompt) =>
    prompt.title.includes('JSON Schema Validation Dataset(千と千尋の神隠し)')
  );
  const prompt2 = prompts.find((prompt) =>
    prompt.title.includes('Text Sentiment Analysis')
  );
  const prompt3 = prompts.find((prompt) =>
    prompt.title.includes('Advanced Schema Validator')
  );

  const promptRepository = dataSource.getRepository(Prompt);
  const allPrompts = await promptRepository.find();

  if (
    !gpt4Model ||
    !claudeModel ||
    !geminiModel ||
    !benchmark_data1 ||
    !benchmark_data2 ||
    !prompt1 ||
    !prompt2 ||
    !prompt3 ||
    allPrompts.length === 0
  )
    return;

  const evaluations = [
    // gpt4Model
    {
      f1_score: 0.92,
      is_latest: true,
      modelId: gpt4Model.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt1.id,
    },
    {
      f1_score: 0.87,
      is_latest: true,
      modelId: gpt4Model.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt2.id,
    },
    {
      f1_score: 0.89,
      is_latest: true,
      modelId: gpt4Model.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt3.id,
    },
    {
      f1_score: 0.85,
      is_latest: true,
      modelId: gpt4Model.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt1.id,
    },
    {
      f1_score: 0.91,
      is_latest: true,
      modelId: gpt4Model.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt2.id,
    },
    {
      f1_score: 0.88,
      is_latest: true,
      modelId: gpt4Model.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt3.id,
    },

    // claudeModel
    {
      f1_score: 0.84,
      is_latest: true,
      modelId: claudeModel.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt1.id,
    },
    {
      f1_score: 0.86,
      is_latest: true,
      modelId: claudeModel.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt2.id,
    },
    {
      f1_score: 0.83,
      is_latest: true,
      modelId: claudeModel.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt3.id,
    },
    {
      f1_score: 0.9,
      is_latest: true,
      modelId: claudeModel.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt1.id,
    },
    {
      f1_score: 0.87,
      is_latest: true,
      modelId: claudeModel.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt2.id,
    },
    {
      f1_score: 0.85,
      is_latest: true,
      modelId: claudeModel.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt3.id,
    },

    // geminiModel
    {
      f1_score: 0.81,
      is_latest: true,
      modelId: geminiModel.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt1.id,
    },
    {
      f1_score: 0.84,
      is_latest: true,
      modelId: geminiModel.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt2.id,
    },
    {
      f1_score: 0.79,
      is_latest: true,
      modelId: geminiModel.id,
      benchmarkDatasetId: benchmark_data1.id,
      promptId: prompt3.id,
    },
    {
      f1_score: 0.86,
      is_latest: true,
      modelId: geminiModel.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt1.id,
    },
    {
      f1_score: 0.82,
      is_latest: true,
      modelId: geminiModel.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt2.id,
    },
    {
      f1_score: 0.88,
      is_latest: true,
      modelId: geminiModel.id,
      benchmarkDatasetId: benchmark_data2.id,
      promptId: prompt3.id,
    },
  ];

  for (const evaluationData of evaluations) {
    const existingEvaluation = await evaluationRepository.findOne({
      where: {
        modelId: evaluationData.modelId,
        benchmarkDatasetId: evaluationData.benchmarkDatasetId,
        promptId: evaluationData.promptId,
      },
    });
    if (!existingEvaluation) {
      const evaluation = evaluationRepository.create(evaluationData);
      await evaluationRepository.save(evaluation);
    }
  }
}

export async function initData(): Promise<void> {
  const dataSource = new DataSource(getDataSourceOptions());

  try {
    await dataSource.initialize();
    console.log('Database connection established');

    const users = await insertUsers(dataSource);
    console.log('Users inserted');

    const models = await insertLlmModels(dataSource);
    console.log('LLM models inserted');

    await insertConfigs(dataSource);
    console.log('Configs inserted');

    await insertExports(dataSource, users);
    console.log('Exports inserted');

    const organizations = await insertOrganizations(dataSource, users);
    console.log('Organizations inserted and user linked');

    const benchmarkDatasets = await insertBenchmarkDatasets(
      dataSource,
      users,
      organizations
    );
    console.log('Benchmark datasets inserted');

    await insertPrompts(dataSource, users, models, benchmarkDatasets);
    console.log('Prompts inserted');

    const prompts = await dataSource.getRepository(Prompt).find();
    await insertEvaluations(dataSource, models, benchmarkDatasets, prompts);
    console.log('Evaluations inserted');

    console.log('All sample data has been inserted successfully');
  } catch (error) {
    console.error('Error initializing data:', error);
    throw error;
  } finally {
    await dataSource.destroy();
    console.log('Database connection closed');
  }
}

if (require.main === module) {
  initData().catch(console.error);
}
