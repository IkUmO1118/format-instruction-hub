import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameContentToFormatInstruction1650000000002 implements MigrationInterface {
  name = 'RenameContentToFormatInstruction1650000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "prompts" 
      RENAME COLUMN "content" TO "format_instruction"
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "prompts" 
      RENAME COLUMN "format_instruction" TO "content"
    `);
  }
}