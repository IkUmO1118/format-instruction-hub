import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1650000000001 implements MigrationInterface {
  name = 'InitialSchema1650000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable foreign key constraints
    await queryRunner.query(`PRAGMA foreign_keys = ON`);

    // Create organizations table
    await queryRunner.query(`
      CREATE TABLE "organizations" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "name" varchar(255) NOT NULL,
        "description" text,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "username" varchar(255) NOT NULL,
        "email" varchar(255) NOT NULL,
        "role" varchar(50) NOT NULL,
        "organization_id" integer,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "CHK_users_role" CHECK ("role" IN ('admin', 'user')),
        CONSTRAINT "FK_users_organization_id" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    // Create llm_models table
    await queryRunner.query(`
      CREATE TABLE "llm_models" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "name" varchar(255) NOT NULL,
        "version" varchar(50),
        "description" text,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // Create prompts table
    await queryRunner.query(`
      CREATE TABLE "prompts" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "title" varchar(255) NOT NULL,
        "content" text NOT NULL,
        "f1_score" real,
        "model_id" integer NOT NULL,
        "created_by" integer NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_prompts_model_id" FOREIGN KEY ("model_id") REFERENCES "llm_models" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_prompts_created_by" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    // Create benchmark_dataset table
    await queryRunner.query(`
      CREATE TABLE "benchmark_dataset" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "name" varchar(255) NOT NULL,
        "description" text,
        "created_by" integer NOT NULL,
        "organization_id" integer,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_benchmark_dataset_created_by" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_benchmark_dataset_organization_id" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    // Create dataset_items table
    await queryRunner.query(`
      CREATE TABLE "dataset_items" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "dataset_id" integer NOT NULL,
        "input_text" text NOT NULL,
        "expected_schema" text NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_dataset_items_dataset_id" FOREIGN KEY ("dataset_id") REFERENCES "benchmark_dataset" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    // Create evaluations table
    await queryRunner.query(`
      CREATE TABLE "evaluations" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "prompt_id" integer NOT NULL,
        "benchmark_dataset_id" integer NOT NULL,
        "llm_model_id" integer NOT NULL,
        "score" real,
        "result_details" text,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_evaluations_prompt_id" FOREIGN KEY ("prompt_id") REFERENCES "prompts" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_evaluations_benchmark_dataset_id" FOREIGN KEY ("benchmark_dataset_id") REFERENCES "benchmark_dataset" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_evaluations_llm_model_id" FOREIGN KEY ("llm_model_id") REFERENCES "llm_models" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    // Create exports table
    await queryRunner.query(`
      CREATE TABLE "exports" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "file_path" text NOT NULL,
        "format" varchar(50) NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "created_by" integer NOT NULL,
        CONSTRAINT "CHK_exports_format" CHECK ("format" IN ('SQLite', 'dump')),
        CONSTRAINT "FK_exports_created_by" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    // Create configs table
    await queryRunner.query(`
      CREATE TABLE "configs" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "mode" varchar(50) NOT NULL,
        "settings_json" text NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "CHK_configs_mode" CHECK ("mode" IN ('SaaS', 'Standalone'))
      )
    `);

    // Create indexes for performance
    await queryRunner.query(
      `CREATE INDEX "IDX_users_email" ON "users" ("email")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_prompts_created_at" ON "prompts" ("created_at")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_evaluations_created_at" ON "evaluations" ("created_at")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_evaluations_score" ON "evaluations" ("score")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_evaluations_score"`);
    await queryRunner.query(`DROP INDEX "IDX_evaluations_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_prompts_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_users_email"`);

    // Drop tables in reverse dependency order
    // Foreign key constraints will be dropped automatically with the tables
    await queryRunner.query(`DROP TABLE "configs"`);
    await queryRunner.query(`DROP TABLE "exports"`);
    await queryRunner.query(`DROP TABLE "evaluations"`);
    await queryRunner.query(`DROP TABLE "dataset_items"`);
    await queryRunner.query(`DROP TABLE "benchmark_dataset"`);
    await queryRunner.query(`DROP TABLE "prompts"`);
    await queryRunner.query(`DROP TABLE "llm_models"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "organizations"`);
  }
}
