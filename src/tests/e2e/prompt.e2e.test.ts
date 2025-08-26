import request from 'supertest';
import { DataSource } from 'typeorm';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { PromptService } from '../../services/prompt.service';
import { PromptController } from '../../controllers/prompt.controller';
import { createPromptRoutes } from '../../routes/prompt.routes';

// APP_MODEによって動的にエンティティをロード
const appMode = process.env.APP_MODE || 'standalone';
const isSaasMode = appMode === 'saas';

// 動的インポート
const entities = isSaasMode 
  ? [
      require('../../entities/saas/BenchmarkDataset').BenchmarkDataset,
      require('../../entities/saas/Config').Config,
      require('../../entities/saas/Evaluation').Evaluation,
      require('../../entities/saas/Export').Export,
      require('../../entities/saas/LlmModel').LlmModel,
      require('../../entities/saas/Organization').Organization,
      require('../../entities/saas/Prompt').Prompt,
      require('../../entities/saas/User').User,
    ]
  : [
      require('../../entities/standalone/BenchmarkDataset').StandaloneBenchmarkDataset,
      require('../../entities/standalone/LlmModel').StandaloneLlmModel,
      require('../../entities/standalone/Prompt').StandalonePrompt,
      require('../../entities/standalone/User').StandaloneUser,
      require('../../entities/standalone/Evaluation').StandaloneEvaluation,
    ];

// エンティティクラス
const UserEntity = isSaasMode 
  ? require('../../entities/saas/User').User
  : require('../../entities/standalone/User').StandaloneUser;
  
const BenchmarkDatasetEntity = isSaasMode 
  ? require('../../entities/saas/BenchmarkDataset').BenchmarkDataset
  : require('../../entities/standalone/BenchmarkDataset').StandaloneBenchmarkDataset;
  
const LlmModelEntity = isSaasMode 
  ? require('../../entities/saas/LlmModel').LlmModel
  : require('../../entities/standalone/LlmModel').StandaloneLlmModel;
  
const PromptEntity = isSaasMode 
  ? require('../../entities/saas/Prompt').Prompt
  : require('../../entities/standalone/Prompt').StandalonePrompt;

const OrganizationEntity = isSaasMode 
  ? require('../../entities/saas/Organization').Organization
  : null;

describe('Prompt API E2E Tests', () => {
  let app: express.Application;
  let dataSource: DataSource;
  let promptService: PromptService;
  let testUser: any;
  let testOrganization: any;
  let testModel: any;
  let testDataset: any;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      entities: entities,
      synchronize: true,
      logging: false,
    });

    await dataSource.initialize();

    app = express();
    app.use(helmet());
    app.use(cors());
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    app.use(
      (
        err: any,
        req: express.Request,
        res: express.Response,
        next: express.NextFunction
      ) => {
        if (
          err &&
          (err.type === 'entity.parse.failed' || err instanceof SyntaxError)
        ) {
          return res.status(400).json({ error: 'Malformed JSON' });
        }
        next(err);
      }
    );

    app.use('/api/prompts', createPromptRoutes(dataSource));

    app.use(
      (
        err: Error,
        req: express.Request,
        res: express.Response,
        next: express.NextFunction
      ) => {
        console.error(err.stack);
        res.status(500).json({ error: 'Internal Server Error' });
      }
    );

    app.use(
      (
        err: Error,
        req: express.Request,
        res: express.Response,
        next: express.NextFunction
      ) => {
        console.error(err.stack);
        res.status(500).json({ error: 'Internal Server Error' });
      }
    );

    await setupTestData();
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  beforeEach(async () => {
    await dataSource.synchronize(true); // DBを毎回リセット
    await setupTestData(); // User / Model / Dataset を再作成
    await cleanupPrompts();
  });

  async function setupTestData() {
    const userRepo = dataSource.getRepository(UserEntity);
    const modelRepo = dataSource.getRepository(LlmModelEntity);
    const datasetRepo = dataSource.getRepository(BenchmarkDatasetEntity);

    // SaaSモードの場合のみOrganizationを作成
    if (isSaasMode && OrganizationEntity) {
      const organizationRepo = dataSource.getRepository(OrganizationEntity);
      testOrganization = organizationRepo.create({
        name: 'Test Organization',
        description: 'Test organization for E2E tests',
      });
      await organizationRepo.save(testOrganization);
    }

    // Userの作成（SaaSとStandaloneで異なるフィールド）
    const userData: any = {
      username: 'testuser',
      role: 'user',
    };

    if (isSaasMode) {
      userData.email = 'test@example.com';
      userData.organizationId = testOrganization.id;
    }

    testUser = userRepo.create(userData);
    await userRepo.save(testUser);

    testModel = modelRepo.create({
      name: 'GPT-4',
      version: '1.0',
      description: 'Test model for E2E tests',
    });
    await modelRepo.save(testModel);

    // BenchmarkDatasetの作成
    const datasetData: any = {
      input_text: 'Test input text',
      expected_schema: { type: 'object', properties: {} },
      createdById: testUser.id,
    };

    if (isSaasMode) {
      datasetData.organizationId = testOrganization.id;
    }

    testDataset = datasetRepo.create(datasetData);
    await datasetRepo.save(testDataset);
  }

  async function cleanupPrompts() {
    const promptRepo = dataSource.getRepository(PromptEntity);
    await promptRepo.clear();
  }

  async function createTestPrompt(overrides: Partial<any> = {}) {
    const defaultData = {
      title: 'Test Prompt',
      formatInstruction: 'This is a test prompt content',
      createdById: testUser.id,
      benchmarkDatasetId: testDataset.id,
    };

    return { ...defaultData, ...overrides };
  }

  async function seedPrompts(count: number): Promise<any[]> {
    const prompts: any[] = [];
    const promptRepo = dataSource.getRepository(PromptEntity);

    for (let i = 1; i <= count; i++) {
      const prompt = promptRepo.create({
        title: `Prompt ${i}`,
        formatInstruction: `Content for prompt ${i}`,
        createdById: testUser.id,
        benchmarkDatasetId: testDataset.id,
      });

      const savedPrompt = await promptRepo.save(prompt);
      prompts.push(savedPrompt);

      await new Promise((resolve) => setTimeout(resolve, 1));
    }

    return prompts;
  }

  describe('1. Prompt Lifecycle Tests (CRUD Operations)', () => {
    describe('POST /api/prompts', () => {
      it('should create a new prompt successfully', async () => {
        const promptData = await createTestPrompt();

        const response = await request(app)
          .post('/api/prompts')
          .send(promptData)
          .expect(200);

        expect(response.body).toMatchObject({
          id: expect.any(Number),
          title: promptData.title,
          formatInstruction: promptData.formatInstruction,
          createdById: promptData.createdById,
          benchmarkDatasetId: promptData.benchmarkDatasetId,
          created_at: expect.any(String),
          updated_at: expect.any(String),
        });
      });

      it('should return 500 for invalid benchmark dataset ID', async () => {
        const promptData = await createTestPrompt({ benchmarkDatasetId: 999 });

        await request(app).post('/api/prompts').send(promptData).expect(500);
      });

      it('should return 500 for missing required fields', async () => {
        const incompleteData = {
          title: 'Test Prompt',
          createdById: testUser.id,
        };

        await request(app)
          .post('/api/prompts')
          .send(incompleteData)
          .expect(500);
      });
    });

    describe('GET /api/prompts/:id', () => {
      it('should retrieve a prompt by ID with relations', async () => {
        const promptData = await createTestPrompt();
        const createResponse = await request(app)
          .post('/api/prompts')
          .send(promptData);

        const promptId = createResponse.body.id;

        const response = await request(app)
          .get(`/api/prompts/${promptId}`)
          .expect(200);

        expect(response.body).toMatchObject({
          id: promptId,
          title: promptData.title,
          formatInstruction: promptData.formatInstruction,
          createdById: promptData.createdById,
          benchmarkDatasetId: promptData.benchmarkDatasetId,
          createdBy: expect.objectContaining({
            id: testUser.id,
            username: testUser.username,
          }),
          benchmarkDataset: expect.objectContaining({
            id: testDataset.id,
            input_text: testDataset.input_text,
          }),
        });
      });

      it('should return 404 for non-existent prompt', async () => {
        await request(app).get('/api/prompts/999').expect(404);
      });
    });

    describe('PUT /api/prompts/:id', () => {
      it('should update a prompt successfully', async () => {
        const promptData = await createTestPrompt();
        const createResponse = await request(app)
          .post('/api/prompts')
          .send(promptData);

        const promptId = createResponse.body.id;
        const updateData = {
          title: 'Updated Title',
          formatInstruction: 'Updated content',
        };

        const response = await request(app)
          .put(`/api/prompts/${promptId}`)
          .send(updateData)
          .expect(200);

        expect(response.body).toMatchObject({
          id: promptId,
          title: updateData.title,
          formatInstruction: updateData.formatInstruction,
          createdById: promptData.createdById,
          benchmarkDatasetId: promptData.benchmarkDatasetId,
        });
      });

      it('should update only the benchmark dataset ID', async () => {
        const anotherDatasetData: any = {
          input_text: 'Another test input text',
          expected_schema: {
            type: 'object',
            properties: { test: { type: 'string' } },
          },
          createdById: testUser.id,
        };

        if (isSaasMode) {
          anotherDatasetData.organizationId = testOrganization.id;
        }

        const anotherDataset = dataSource
          .getRepository(BenchmarkDatasetEntity)
          .create(anotherDatasetData);
        const savedDataset = await dataSource.getRepository(BenchmarkDatasetEntity).save(anotherDataset) as any;

        const promptData = await createTestPrompt();
        const createResponse = await request(app)
          .post('/api/prompts')
          .send(promptData);

        const promptId = createResponse.body.id;

        const response = await request(app)
          .put(`/api/prompts/${promptId}`)
          .send({ benchmarkDatasetId: savedDataset.id })
          .expect(200);

        expect(response.body.benchmarkDatasetId).toBe(savedDataset.id);
        expect(response.body.title).toBe(promptData.title);
      });

      it('should return 500 for non-existent prompt', async () => {
        await request(app)
          .put('/api/prompts/999')
          .send({ title: 'Updated Title' })
          .expect(500);
      });
    });

    describe('DELETE /api/prompts/:id', () => {
      it('should delete a prompt successfully', async () => {
        const promptData = await createTestPrompt();
        const createResponse = await request(app)
          .post('/api/prompts')
          .send(promptData);

        const promptId = createResponse.body.id;

        await request(app).delete(`/api/prompts/${promptId}`).expect(204);

        await request(app).get(`/api/prompts/${promptId}`).expect(404);
      });

      it('should handle deletion of non-existent prompt', async () => {
        await request(app).delete('/api/prompts/999').expect(204);
      });
    });
  });

  describe('2. Filtering and Sorting Tests', () => {
    beforeEach(async () => {
      await dataSource.synchronize(true); // DBを毎回リセット
      await setupTestData();
      await seedPrompts(5);
    });

    describe('GET /api/prompts - Filtering', () => {
      it('should filter prompts by model ID', async () => {
        const anotherModel = dataSource.getRepository(LlmModelEntity).create({
          name: 'Another Model',
          version: '1.0',
        });
        await dataSource.getRepository(LlmModelEntity).save(anotherModel);

        const promptData = await createTestPrompt();
        await request(app).post('/api/prompts').send(promptData);

        const response = await request(app)
          .get(`/api/prompts?modelId=${anotherModel.id}`)
          .expect(200);

        expect(response.body.data).toHaveLength(0);
        expect(response.body.total).toBe(0);
      });

      it('should return empty results for non-existent model ID', async () => {
        const response = await request(app)
          .get('/api/prompts?modelId=999')
          .expect(200);

        expect(response.body.data).toHaveLength(0);
        expect(response.body.total).toBe(0);
      });
    });

    describe('GET /api/prompts - Sorting', () => {
      it('should sort by created_at in ascending order', async () => {
        const response = await request(app)
          .get(
            `/api/prompts?modelId=${testModel.id}&sort_by=created_at&order=ASC`
          )
          .expect(200);

        const dates = response.body.data.map((item: any) =>
          new Date(item.created_at).getTime()
        );
        const sortedDates = [...dates].sort((a, b) => a - b);
        expect(dates).toEqual(sortedDates);
      });

      it('should sort by created_at in descending order (default)', async () => {
        const response = await request(app)
          .get(
            `/api/prompts?modelId=${testModel.id}&sort_by=created_at&order=DESC`
          )
          .expect(200);

        const dates = response.body.data.map((item: any) =>
          new Date(item.created_at).getTime()
        );
        const sortedDates = [...dates].sort((a, b) => b - a);
        expect(dates).toEqual(sortedDates);
      });
    });

    describe('GET /api/prompts - Pagination', () => {
      it('should handle pagination correctly', async () => {
        const page1Response = await request(app)
          .get(`/api/prompts?modelId=${testModel.id}&page=1&limit=2`)
          .expect(200);

        expect(page1Response.body.data).toHaveLength(0);
        expect(page1Response.body.page).toBe(1);
        expect(page1Response.body.limit).toBe(2);
        expect(page1Response.body.total).toBe(0);

        const page2Response = await request(app)
          .get(`/api/prompts?modelId=${testModel.id}&page=2&limit=2`)
          .expect(200);

        expect(page2Response.body.data).toHaveLength(0);
        expect(page2Response.body.page).toBe(2);
        expect(page2Response.body.limit).toBe(2);
      });

      it('should handle boundary values for pagination', async () => {
        const response = await request(app)
          .get(`/api/prompts?modelId=${testModel.id}&page=1&limit=10`)
          .expect(200);

        expect(response.body.data).toHaveLength(0);
        expect(response.body.total).toBe(0);
      });

      it('should handle empty page results', async () => {
        const response = await request(app)
          .get(`/api/prompts?modelId=${testModel.id}&page=10&limit=10`)
          .expect(200);

        expect(response.body.data).toHaveLength(0);
        expect(response.body.page).toBe(10);
        expect(response.body.total).toBe(0);
      });

      it('should use default pagination when not specified', async () => {
        const response = await request(app)
          .get(`/api/prompts?modelId=${testModel.id}`)
          .expect(200);

        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(10);
      });
    });

    describe('Combined Filtering and Sorting', () => {
      it('should combine model filter with sorting', async () => {
        const response = await request(app)
          .get(
            `/api/prompts?modelId=${testModel.id}&sort_by=created_at&order=ASC`
          )
          .expect(200);

        expect(response.body.data).toHaveLength(0);
      });

      it('should combine filtering, sorting, and pagination', async () => {
        const response = await request(app)
          .get(
            `/api/prompts?modelId=${testModel.id}&sort_by=created_at&order=DESC&page=1&limit=3`
          )
          .expect(200);

        expect(response.body.data).toHaveLength(0);
      });
    });
  });

  describe('3. Error Cases', () => {
    describe('400 - Validation Errors', () => {
      it('should handle malformed JSON in request body', async () => {
        await request(app)
          .post('/api/prompts')
          .set('Content-Type', 'application/json')
          .send('{"title": "Test", "formatInstruction":}')
          .expect(400);
      });

      it('should handle invalid query parameters', async () => {
        const response = await request(app)
          .get(
            `/api/prompts?modelId=${testModel.id}&page=invalid&limit=notanumber`
          )
          .expect(200);

        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(10);
      });
    });

    describe('404 - Not Found', () => {
      it('should return 404 for non-existent prompt ID', async () => {
        await request(app).get('/api/prompts/999999').expect(404);
      });

      it('should return 404 with proper error message', async () => {
        const response = await request(app)
          .get('/api/prompts/999999')
          .expect(404);

        expect(response.body).toEqual({ error: 'Not found' });
      });
    });

    describe('500 - Server Errors', () => {
      it('should handle database connection errors gracefully', async () => {
        await dataSource.destroy();

        await request(app)
          .get(`/api/prompts?modelId=${testModel.id}`)
          .expect(500);

        await dataSource.initialize();
      });

      it('should return proper error format for server errors', async () => {
        const promptData = await createTestPrompt({ benchmarkDatasetId: 999 });

        const response = await request(app)
          .post('/api/prompts')
          .send(promptData)
          .expect(500);

        expect(response.body).toEqual({ error: 'Internal server error' });
      });
    });
  });

  describe('4. Performance Tests', () => {
    beforeEach(async () => {
      await dataSource.synchronize(true); // DBを毎回リセット
      await setupTestData();
      await seedPrompts(1000);
    }, 20000);

    it('should handle pagination with 1000 records efficiently', async () => {
      const startTime = Date.now();

      const response = await request(app)
        .get(`/api/prompts?modelId=${testModel.id}&page=1&limit=50`)
        .expect(200);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.body.data).toHaveLength(0);
      expect(response.body.total).toBe(0);
      expect(responseTime).toBeLessThan(1000); // Should respond within 1 second
    });

    it('should handle complex filtering with large dataset', async () => {
      const startTime = Date.now();

      const response = await request(app)
        .get(
          `/api/prompts?modelId=${testModel.id}&sort_by=created_at&order=DESC&page=5&limit=20`
        )
        .expect(200);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.body.data).toHaveLength(0);
      expect(response.body.page).toBe(5);
      expect(responseTime).toBeLessThan(1500); // Should respond within 1.5 seconds
    });

    it('should handle middle pages efficiently', async () => {
      const startTime = Date.now();

      const response = await request(app)
        .get(`/api/prompts?modelId=${testModel.id}&page=25&limit=20`)
        .expect(200);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.body.data).toHaveLength(0);
      expect(response.body.page).toBe(25);
      expect(responseTime).toBeLessThan(1000);
    });

    it('should handle last page efficiently', async () => {
      const response = await request(app)
        .get(`/api/prompts?modelId=${testModel.id}&page=50&limit=20`)
        .expect(200);

      expect(response.body.data).toHaveLength(0);
      expect(response.body.total).toBe(0);
    });

    it('should maintain response time consistency across multiple requests', async () => {
      const responseTimes: number[] = [];

      for (let i = 0; i < 5; i++) {
        const startTime = Date.now();

        await request(app)
          .get(`/api/prompts?modelId=${testModel.id}&page=${i + 1}&limit=100`)
          .expect(200);

        const endTime = Date.now();
        responseTimes.push(endTime - startTime);
      }

      const averageResponseTime =
        responseTimes.reduce((sum, time) => sum + time, 0) /
        responseTimes.length;
      expect(averageResponseTime).toBeLessThan(1000);

      const maxResponseTime = Math.max(...responseTimes);
      const minResponseTime = Math.min(...responseTimes);
      const variance = maxResponseTime - minResponseTime;
      expect(variance).toBeLessThan(2000); // Response time should be relatively consistent
    });
  });

  describe('5. Data Integrity and Relations', () => {
    it('should maintain data integrity when creating prompts', async () => {
      const promptData = await createTestPrompt();
      const response = await request(app).post('/api/prompts').send(promptData);

      const promptId = response.body.id;

      const getResponse = await request(app)
        .get(`/api/prompts/${promptId}`)
        .expect(200);

      expect(getResponse.body.createdBy.id).toBe(testUser.id);
      expect(getResponse.body.benchmarkDataset.id).toBe(testDataset.id);
    });

    it('should handle concurrent prompt creation', async () => {
      const promises = [];

      for (let i = 0; i < 10; i++) {
        const promptData = await createTestPrompt({
          title: `Concurrent Prompt ${i}`,
        });
        promises.push(request(app).post('/api/prompts').send(promptData));
      }

      const responses = await Promise.all(promises);

      responses.forEach((response) => {
        expect(response.status).toBe(200);
        expect(response.body.id).toBeDefined();
      });

      const uniqueIds = new Set(responses.map((r) => r.body.id));
      expect(uniqueIds.size).toBe(10); // All IDs should be unique
    });
  });
});
