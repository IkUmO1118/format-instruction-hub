// import { Repository, FindManyOptions, DeepPartial } from 'typeorm';

// export interface PaginationOptions {
//   page: number;
//   limit: number;
//   sortBy?: string;
//   sortOrder?: 'ASC' | 'DESC';
//   filters?: Record<string, any>;
// }

// export interface PaginatedResult<T> {
//   data: T[];
//   total: number;
//   page: number;
//   limit: number;
//   totalPages: number;
// }

// import { ObjectLiteral } from 'typeorm';

// export abstract class BaseRepository<T extends ObjectLiteral> {
//   protected repository: Repository<T>;

//   constructor(repository: Repository<T>) {
//     this.repository = repository;
//   }

//   async findWithPagination(
//     options: PaginationOptions
//   ): Promise<PaginatedResult<T>> {
//     const { page, limit, sortBy, sortOrder = 'ASC', filters = {} } = options;
//     const skip = (page - 1) * limit;

//     const findOptions: FindManyOptions<T> = {
//       skip,
//       take: limit,
//       where: filters,
//     };

//     if (sortBy) {
//       findOptions.order = { [sortBy]: sortOrder } as any;
//     }

//     const [data, total] = await this.repository.findAndCount(findOptions);
//     const totalPages = Math.ceil(total / limit);

//     return {
//       data,
//       total,
//       page,
//       limit,
//       totalPages,
//     };
//   }

//   async findByIdOrFail(id: string): Promise<T> {
//     const entity = await this.repository.findOneBy({ id } as any);
//     if (!entity) {
//       throw new Error(`Entity with id ${id} not found`);
//     }
//     return entity;
//   }

//   async createAndSave(data: DeepPartial<T>): Promise<T> {
//     const entity = this.repository.create(data);
//     return await this.repository.save(entity);
//   }

//   async updateById(id: string, data: DeepPartial<T>): Promise<T> {
//     await this.repository.update({ id } as any, data as any);
//     return await this.findByIdOrFail(id);
//   }

//   async softDelete(id: string): Promise<void> {
//     const result = await this.repository.softDelete({ id } as any);
//     if (result.affected === 0) {
//       throw new Error(`Entity with id ${id} not found`);
//     }
//   }
// }
