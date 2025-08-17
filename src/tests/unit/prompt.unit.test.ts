import { DataSource, Repository } from 'typeorm';
import { PromptService } from '../../services/prompt.service';
import { Prompt } from '../../entities/Prompt';

jest.mock('typeorm', () => {
  const originalModule = jest.requireActual('typeorm');
  return {
    ...originalModule,
    DataSource: jest.fn(),
    Repository: jest.fn(),
    QueryBuilder: jest.fn(),
  };
});

describe('PromptService', () => {
  let promptService: PromptService;
  let mockDataSource: jest.Mocked<DataSource>;
  let mockPromptRepo: jest.Mocked<Repository<Prompt>>;
  let mockQueryBuilder: any;

  beforeEach(() => {
    mockQueryBuilder = {
      createQueryBuilder: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn(),
    };

    mockPromptRepo = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    } as any;

    mockDataSource = {
      getRepository: jest.fn().mockReturnValue(mockPromptRepo),
    } as any;

    promptService = new PromptService(mockDataSource);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create()', () => {
    it('should create a prompt successfully', async () => {
      const promptData = {
        title: 'Test Prompt',
        formatInstruction: 'Test content',
        modelId: 1,
        createdById: 1,
        benchmarkDatasetId: 1,
      };

      const mockPrompt = {
        id: 1,
        ...promptData,
        f1_score: 0.85,
        created_at: new Date(),
        updated_at: new Date(),
      } as Prompt;

      mockPromptRepo.create.mockReturnValue(mockPrompt);
      mockPromptRepo.save.mockResolvedValue(mockPrompt);

      const result = await promptService.create(promptData);

      expect(mockPromptRepo.create).toHaveBeenCalledWith(promptData);
      expect(mockPromptRepo.save).toHaveBeenCalledWith(mockPrompt);
      expect(result).toEqual(mockPrompt);
    });

    it('should throw error for invalid LLM model ID', async () => {
      const promptData = {
        title: 'Test Prompt',
        formatInstruction: 'Test content',
        modelId: 999,
        createdById: 1,
        benchmarkDatasetId: 1,
      };

      const dbError = new Error('Foreign key constraint violation');
      mockPromptRepo.create.mockReturnValue(promptData as Prompt);
      mockPromptRepo.save.mockRejectedValue(dbError);

      await expect(promptService.create(promptData)).rejects.toThrow(dbError);
    });

    it('should throw error for missing required fields', async () => {
      const incompleteData = {
        title: 'Test Prompt',
        modelId: 1,
        createdById: 1,
        benchmarkDatasetId: 1,
      } as any;

      const validationError = new Error('formatInstruction is required');
      mockPromptRepo.create.mockReturnValue(incompleteData as Prompt);
      mockPromptRepo.save.mockRejectedValue(validationError);

      await expect(promptService.create(incompleteData)).rejects.toThrow(
        validationError
      );
    });
  });

  describe('findAll()', () => {
    const mockPrompts = [
      {
        id: 1,
        title: 'Prompt 1',
        formatInstruction: 'Content 1',
        f1_score: 0.85,
        modelId: 1,
        createdById: 1,
        benchmarkDatasetId: 1,
        created_at: new Date('2023-01-01'),
        updated_at: new Date('2023-01-01'),
      },
      {
        id: 2,
        title: 'Prompt 2',
        formatInstruction: 'Content 2',
        f1_score: 0.92,
        modelId: 2,
        createdById: 1,
        benchmarkDatasetId: 1,
        created_at: new Date('2023-01-02'),
        updated_at: new Date('2023-01-02'),
      },
    ] as Prompt[];

    beforeEach(() => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockPrompts, 2]);
    });

    it('should return all prompts without filters', async () => {
      const result = await promptService.findAll({});

      expect(mockPromptRepo.createQueryBuilder).toHaveBeenCalledWith('prompt');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'prompt.model',
        'model'
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'prompt.createdBy',
        'createdBy'
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'prompt.benchmarkDataset',
        'benchmarkDataset'
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'prompt.created_at',
        'DESC'
      );
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        items: mockPrompts,
        total: 2,
        page: 1,
        limit: 10,
      });
    });

    it('should filter by LLM model ID', async () => {
      await promptService.findAll({ modelId: 1 });

      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'prompt.modelId = :modelId',
        {
          modelId: 1,
        }
      );
    });

    it('should handle pagination correctly', async () => {
      await promptService.findAll({ page: 2, limit: 5 });

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(5);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
    });

    it('should sort by F1 score in ascending order', async () => {
      await promptService.findAll({ sort_by: 'f1_score', order: 'ASC' });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'prompt.f1_score',
        'ASC'
      );
    });

    it('should sort by F1 score in descending order', async () => {
      await promptService.findAll({ sort_by: 'f1_score', order: 'DESC' });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'prompt.f1_score',
        'DESC'
      );
    });

    it('should use default pagination when not specified', async () => {
      await promptService.findAll({});

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    });
  });

  describe('update()', () => {
    it('should update prompt successfully with partial data', async () => {
      const updateData = { title: 'Updated Title' };
      const mockUpdatedPrompt = {
        id: 1,
        title: 'Updated Title',
        formatInstruction: 'Original content',
        f1_score: 0.85,
        modelId: 1,
        createdById: 1,
        benchmarkDatasetId: 1,
        created_at: new Date(),
        updated_at: new Date(),
      } as Prompt;

      mockPromptRepo.update.mockResolvedValue({ affected: 1 } as any);
      mockPromptRepo.findOne.mockResolvedValue(mockUpdatedPrompt);

      const result = await promptService.update(1, updateData);

      expect(mockPromptRepo.update).toHaveBeenCalledWith(1, updateData);
      expect(mockPromptRepo.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['model', 'createdBy', 'benchmarkDataset'],
      });
      expect(result).toEqual(mockUpdatedPrompt);
    });

    it('should update LLM model successfully', async () => {
      const updateData = { modelId: 2 };
      const mockUpdatedPrompt = {
        id: 1,
        title: 'Test Prompt',
        formatInstruction: 'Test content',
        f1_score: 0.85,
        modelId: 2,
        createdById: 1,
        benchmarkDatasetId: 1,
        created_at: new Date(),
        updated_at: new Date(),
      } as Prompt;

      mockPromptRepo.update.mockResolvedValue({ affected: 1 } as any);
      mockPromptRepo.findOne.mockResolvedValue(mockUpdatedPrompt);

      const result = await promptService.update(1, updateData);

      expect(mockPromptRepo.update).toHaveBeenCalledWith(1, updateData);
      expect(result.modelId).toBe(2);
    });

    it('should throw error when prompt does not exist', async () => {
      const updateData = { title: 'Updated Title' };

      mockPromptRepo.update.mockResolvedValue({ affected: 0 } as any);
      mockPromptRepo.findOne.mockResolvedValue(null);

      await expect(promptService.update(999, updateData)).rejects.toThrow(
        'Prompt not found'
      );
    });
  });

  describe('delete()', () => {
    it('should delete prompt successfully', async () => {
      mockPromptRepo.delete.mockResolvedValue({ affected: 1 } as any);

      await promptService.delete(1);

      expect(mockPromptRepo.delete).toHaveBeenCalledWith(1);
    });

    it('should handle deletion of non-existent prompt', async () => {
      mockPromptRepo.delete.mockResolvedValue({ affected: 0 } as any);

      await promptService.delete(999);

      expect(mockPromptRepo.delete).toHaveBeenCalledWith(999);
    });

    it('should propagate database errors', async () => {
      const dbError = new Error('Database connection failed');
      mockPromptRepo.delete.mockRejectedValue(dbError);

      await expect(promptService.delete(1)).rejects.toThrow(dbError);
    });
  });

  describe('findById()', () => {
    it('should find prompt by ID with relations', async () => {
      const mockPrompt = {
        id: 1,
        title: 'Test Prompt',
        formatInstruction: 'Test content',
        f1_score: 0.85,
        modelId: 1,
        createdById: 1,
        benchmarkDatasetId: 1,
        created_at: new Date(),
        updated_at: new Date(),
      } as Prompt;

      mockPromptRepo.findOne.mockResolvedValue(mockPrompt);

      const result = await promptService.findById(1);

      expect(mockPromptRepo.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['model', 'createdBy', 'benchmarkDataset'],
      });
      expect(result).toEqual(mockPrompt);
    });

    it('should return null when prompt not found', async () => {
      mockPromptRepo.findOne.mockResolvedValue(null);

      const result = await promptService.findById(999);

      expect(result).toBeNull();
    });
  });
});
