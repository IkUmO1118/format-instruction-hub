import request from 'supertest';
import { DataSource } from 'typeorm';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { BenchmarkDataset } from '../../entities/BenchmarkDataset';
import { Config } from '../../entities/Config';
import { DatasetItem } from '../../entities/DatasetItem';
import { Export } from '../../entities/Export';
import { LlmModel } from '../../entities/LlmModel';
import { Organization } from '../../entities/Organization';
import { Prompt } from '../../entities/Prompt';
import { User } from '../../entities/User';
import { PromptService } from '../../services/prompt.service';
import { PromptController } from '../../controllers/prompt.controller';
import { createPromptRoutes } from '../../routes/prompt.routes';

describe('Prompt API E2E Tests', () => {
  let app: express.Application;
  let dataSource: DataSource;
  let promptService: PromptService;
  let testUser: User;
  let testOrganization: Organization;
  let testModel: LlmModel;
  let testDataset: BenchmarkDataset;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      entities: [
        BenchmarkDataset,
        Config,
        DatasetItem,
        Export,
        LlmModel,
        Organization,
        Prompt,
        User,
      ],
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

    promptService = new PromptService(dataSource);
    const promptController = new PromptController(promptService);
    app.use('/api', createPromptRoutes(promptController));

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
    const organizationRepo = dataSource.getRepository(Organization);
    const userRepo = dataSource.getRepository(User);
    const modelRepo = dataSource.getRepository(LlmModel);
    const datasetRepo = dataSource.getRepository(BenchmarkDataset);

    testOrganization = organizationRepo.create({
      name: 'Test Organization',
      description: 'Test organization for E2E tests',
    });
    await organizationRepo.save(testOrganization);

    testUser = userRepo.create({
      username: 'testuser',
      email: 'test@example.com',
      role: 'user',
      organizationId: testOrganization.id,
    });
    await userRepo.save(testUser);

    testModel = modelRepo.create({
      name: 'GPT-4',
      version: '1.0',
      description: 'Test model for E2E tests',
    });
    await modelRepo.save(testModel);

    testDataset = datasetRepo.create({
      name: 'Test Dataset',
      description: 'Test benchmark dataset',
      createdById: testUser.id,
      organizationId: testOrganization.id,
    });
    await datasetRepo.save(testDataset);
  }

  async function cleanupPrompts() {
    const promptRepo = dataSource.getRepository(Prompt);
    await promptRepo.clear();
  }

  async function createTestPrompt(overrides: Partial<any> = {}) {
    const defaultData = {
      title: 'Test Prompt',
      formatInstruction: 'This is a test prompt content',
      modelId: testModel.id,
      createdById: testUser.id,
      benchmarkDatasetId: testDataset.id,
    };

    return { ...defaultData, ...overrides };
  }

  async function seedPrompts(count: number): Promise<Prompt[]> {
    const prompts: Prompt[] = [];
    const promptRepo = dataSource.getRepository(Prompt);

    for (let i = 1; i <= count; i++) {
      const prompt = promptRepo.create({
        title: `Prompt ${i}`,
        formatInstruction: `Content for prompt ${i}`,
        modelId: testModel.id,
        createdById: testUser.id,
        benchmarkDatasetId: testDataset.id,
      });

      prompt.f1_score = Math.round(Math.random() * 100) / 100;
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
          modelId: promptData.modelId,
          createdById: promptData.createdById,
          benchmarkDatasetId: promptData.benchmarkDatasetId,
          f1_score: expect.any(Number),
          created_at: expect.any(String),
          updated_at: expect.any(String),
        });

        expect(response.body.f1_score).toBeGreaterThanOrEqual(0);
        expect(response.body.f1_score).toBeLessThanOrEqual(1);
      });

      it('should return 500 for invalid model ID', async () => {
        const promptData = await createTestPrompt({ modelId: 999 });

        await request(app).post('/api/prompts').send(promptData).expect(500);
      });

      it('should return 500 for missing required fields', async () => {
        const incompleteData = {
          title: 'Test Prompt',
          modelId: testModel.id,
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
          modelId: promptData.modelId,
          createdById: promptData.createdById,
          benchmarkDatasetId: promptData.benchmarkDatasetId,
          f1_score: expect.any(Number),
          model: expect.objectContaining({
            id: testModel.id,
            name: testModel.name,
          }),
          createdBy: expect.objectContaining({
            id: testUser.id,
            username: testUser.username,
          }),
          benchmarkDataset: expect.objectContaining({
            id: testDataset.id,
            name: testDataset.name,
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
          modelId: promptData.modelId,
        });
      });

      it('should update only the model ID', async () => {
        const anotherModel = dataSource.getRepository(LlmModel).create({
          name: 'Claude-3',
          version: '1.0',
          description: 'Another test model',
        });
        await dataSource.getRepository(LlmModel).save(anotherModel);

        const promptData = await createTestPrompt();
        const createResponse = await request(app)
          .post('/api/prompts')
          .send(promptData);

        const promptId = createResponse.body.id;

        const response = await request(app)
          .put(`/api/prompts/${promptId}`)
          .send({ modelId: anotherModel.id })
          .expect(200);

        expect(response.body.modelId).toBe(anotherModel.id);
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
        const anotherModel = dataSource.getRepository(LlmModel).create({
          name: 'Another Model',
          version: '1.0',
        });
        await dataSource.getRepository(LlmModel).save(anotherModel);

        const promptData = await createTestPrompt({ modelId: anotherModel.id });
        await request(app).post('/api/prompts').send(promptData);

        const response = await request(app)
          .get(`/api/prompts?modelId=${anotherModel.id}`)
          .expect(200);

        expect(response.body.items).toHaveLength(1);
        expect(response.body.items[0].modelId).toBe(anotherModel.id);
        expect(response.body.total).toBe(1);
      });

      it('should return empty results for non-existent model ID', async () => {
        const response = await request(app)
          .get('/api/prompts?modelId=999')
          .expect(200);

        expect(response.body.items).toHaveLength(0);
        expect(response.body.total).toBe(0);
      });
    });

    describe('GET /api/prompts - Sorting', () => {
      it('should sort by created_at in ascending order', async () => {
        const response = await request(app)
          .get('/api/prompts?sort_by=created_at&order=ASC')
          .expect(200);

        const dates = response.body.items.map((item: any) =>
          new Date(item.created_at).getTime()
        );
        const sortedDates = [...dates].sort((a, b) => a - b);
        expect(dates).toEqual(sortedDates);
      });

      it('should sort by created_at in descending order (default)', async () => {
        const response = await request(app)
          .get('/api/prompts?sort_by=created_at&order=DESC')
          .expect(200);

        const dates = response.body.items.map((item: any) =>
          new Date(item.created_at).getTime()
        );
        const sortedDates = [...dates].sort((a, b) => b - a);
        expect(dates).toEqual(sortedDates);
      });

      it('should sort by f1_score in ascending order', async () => {
        const response = await request(app)
          .get('/api/prompts?sort_by=f1_score&order=ASC')
          .expect(200);

        const scores = response.body.items.map((item: any) => item.f1_score);
        const sortedScores = [...scores].sort((a, b) => a - b);
        expect(scores).toEqual(sortedScores);
      });

      it('should sort by f1_score in descending order', async () => {
        const response = await request(app)
          .get('/api/prompts?sort_by=f1_score&order=DESC')
          .expect(200);

        const scores = response.body.items.map((item: any) => item.f1_score);
        const sortedScores = [...scores].sort((a, b) => b - a);
        expect(scores).toEqual(sortedScores);
      });
    });

    describe('GET /api/prompts - Pagination', () => {
      it('should handle pagination correctly', async () => {
        const page1Response = await request(app)
          .get('/api/prompts?page=1&limit=2')
          .expect(200);

        expect(page1Response.body.items).toHaveLength(2);
        expect(page1Response.body.page).toBe(1);
        expect(page1Response.body.limit).toBe(2);
        expect(page1Response.body.total).toBe(5);

        const page2Response = await request(app)
          .get('/api/prompts?page=2&limit=2')
          .expect(200);

        expect(page2Response.body.items).toHaveLength(2);
        expect(page2Response.body.page).toBe(2);
        expect(page2Response.body.limit).toBe(2);

        const page1Ids = page1Response.body.items.map((item: any) => item.id);
        const page2Ids = page2Response.body.items.map((item: any) => item.id);
        expect(page1Ids).not.toEqual(page2Ids);
      });

      it('should handle boundary values for pagination', async () => {
        const response = await request(app)
          .get('/api/prompts?page=1&limit=10')
          .expect(200);

        expect(response.body.items).toHaveLength(5);
        expect(response.body.total).toBe(5);
      });

      it('should handle empty page results', async () => {
        const response = await request(app)
          .get('/api/prompts?page=10&limit=10')
          .expect(200);

        expect(response.body.items).toHaveLength(0);
        expect(response.body.page).toBe(10);
        expect(response.body.total).toBe(5);
      });

      it('should use default pagination when not specified', async () => {
        const response = await request(app).get('/api/prompts').expect(200);

        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(20);
      });
    });

    describe('Combined Filtering and Sorting', () => {
      it('should combine model filter with sorting', async () => {
        const response = await request(app)
          .get(
            `/api/prompts?modelId=${testModel.id}&sort_by=f1_score&order=ASC`
          )
          .expect(200);

        expect(
          response.body.items.every(
            (item: any) => item.modelId === testModel.id
          )
        ).toBe(true);

        const scores = response.body.items.map((item: any) => item.f1_score);
        const sortedScores = [...scores].sort((a, b) => a - b);
        expect(scores).toEqual(sortedScores);
      });

      it('should combine filtering, sorting, and pagination', async () => {
        const response = await request(app)
          .get(
            `/api/prompts?modelId=${testModel.id}&sort_by=created_at&order=DESC&page=1&limit=3`
          )
          .expect(200);

        expect(response.body.items).toHaveLength(3);
        expect(
          response.body.items.every(
            (item: any) => item.modelId === testModel.id
          )
        ).toBe(true);

        const dates = response.body.items.map((item: any) =>
          new Date(item.created_at).getTime()
        );
        const sortedDates = [...dates].sort((a, b) => b - a);
        expect(dates).toEqual(sortedDates);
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
          .get('/api/prompts?page=invalid&limit=notanumber')
          .expect(200);

        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(20);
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

        await request(app).get('/api/prompts').expect(500);

        await dataSource.initialize();
      });

      it('should return proper error format for server errors', async () => {
        const promptData = await createTestPrompt({ modelId: 999 });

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
        .get('/api/prompts?page=1&limit=50')
        .expect(200);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.body.items).toHaveLength(50);
      expect(response.body.total).toBe(1000);
      expect(responseTime).toBeLessThan(1000); // Should respond within 1 second
    });

    it('should handle complex filtering with large dataset', async () => {
      const startTime = Date.now();

      const response = await request(app)
        .get(
          `/api/prompts?modelId=${testModel.id}&sort_by=f1_score&order=DESC&page=5&limit=20`
        )
        .expect(200);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.body.items).toHaveLength(20);
      expect(response.body.page).toBe(5);
      expect(responseTime).toBeLessThan(1500); // Should respond within 1.5 seconds
    });

    it('should handle middle pages efficiently', async () => {
      const startTime = Date.now();

      const response = await request(app)
        .get('/api/prompts?page=25&limit=20')
        .expect(200);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.body.items).toHaveLength(20);
      expect(response.body.page).toBe(25);
      expect(responseTime).toBeLessThan(1000);
    });

    it('should handle last page efficiently', async () => {
      const response = await request(app)
        .get('/api/prompts?page=50&limit=20')
        .expect(200);

      expect(response.body.items).toHaveLength(20);
      expect(response.body.total).toBe(1000);
    });

    it('should maintain response time consistency across multiple requests', async () => {
      const responseTimes: number[] = [];

      for (let i = 0; i < 5; i++) {
        const startTime = Date.now();

        await request(app)
          .get(`/api/prompts?page=${i + 1}&limit=100`)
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

      expect(getResponse.body.model.id).toBe(testModel.id);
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

    it('should ensure f1_score is automatically generated', async () => {
      const promptData = await createTestPrompt();
      delete (promptData as any).f1_score; // Ensure f1_score is not provided

      const response = await request(app).post('/api/prompts').send(promptData);

      expect(response.body.f1_score).toBeDefined();
      expect(response.body.f1_score).toBeGreaterThanOrEqual(0);
      expect(response.body.f1_score).toBeLessThanOrEqual(1);
    });
  });
});
