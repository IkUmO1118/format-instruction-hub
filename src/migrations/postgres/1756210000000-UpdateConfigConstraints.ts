import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateConfigConstraints1756210000000 implements MigrationInterface {
  name = 'UpdateConfigConstraints1756210000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the existing primary key constraint
    await queryRunner.query(`ALTER TABLE "configs" DROP CONSTRAINT IF EXISTS "PK_configs"`);
    
    // Drop the existing id column and recreate with constraints
    await queryRunner.query(`ALTER TABLE "configs" DROP COLUMN IF EXISTS "id"`);
    
    // Add new id column with default value and primary key constraint
    await queryRunner.query(`ALTER TABLE "configs" ADD COLUMN "id" integer NOT NULL DEFAULT 1`);
    await queryRunner.query(`ALTER TABLE "configs" ADD CONSTRAINT "PK_configs" PRIMARY KEY ("id")`);
    
    // Add check constraint to ensure id is always 1
    await queryRunner.query(`ALTER TABLE "configs" ADD CONSTRAINT "CHK_configs_id_single" CHECK ("id" = 1)`);
    
    // Ensure there's exactly one row with id = 1 (if table has data)
    await queryRunner.query(`DELETE FROM "configs" WHERE "id" != 1`);
    await queryRunner.query(`
      INSERT INTO "configs" ("id", "mode", "settings_json", "created_at")
      SELECT 1, 'SaaS', '{}', NOW()
      WHERE NOT EXISTS (SELECT 1 FROM "configs" WHERE "id" = 1)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove the check constraint
    await queryRunner.query(`ALTER TABLE "configs" DROP CONSTRAINT IF EXISTS "CHK_configs_id_single"`);
    
    // Drop the current primary key
    await queryRunner.query(`ALTER TABLE "configs" DROP CONSTRAINT IF EXISTS "PK_configs"`);
    
    // Drop the current id column
    await queryRunner.query(`ALTER TABLE "configs" DROP COLUMN IF EXISTS "id"`);
    
    // Recreate id column as auto-incrementing primary key
    await queryRunner.query(`ALTER TABLE "configs" ADD COLUMN "id" SERIAL PRIMARY KEY`);
  }
}