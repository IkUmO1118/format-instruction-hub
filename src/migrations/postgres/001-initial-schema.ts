import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1650000000001 implements MigrationInterface {
  name = 'InitialSchema1650000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "organizations" (
        "id" SERIAL NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_6b031fcd0863e3f6b44230163f9" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL NOT NULL,
        "username" character varying(255) NOT NULL,
        "email" character varying(255) NOT NULL,
        "role" character varying(50) NOT NULL,
        "organization_id" integer,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
        CONSTRAINT "CHK_users_role" CHECK ("role" IN ('admin', 'general', 'corporate')),
        CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "llm_models" (
        "id" SERIAL NOT NULL,
        "name" character varying(255) NOT NULL,
        "version" character varying(50),
        "description" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_llm_models_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "prompts" (
        "id" SERIAL NOT NULL,
        "title" character varying(255) NOT NULL,
        "content" text NOT NULL,
        "f1_score" real,
        "model_id" integer NOT NULL,
        "created_by" integer NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_prompts_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "benchmark_dataset" (
        "id" SERIAL NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text,
        "created_by" integer NOT NULL,
        "organization_id" integer,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_benchmark_dataset_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "dataset_items" (
        "id" SERIAL NOT NULL,
        "dataset_id" integer NOT NULL,
        "input_text" text NOT NULL,
        "expected_schema" jsonb NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_dataset_items_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "evaluations" (
        "id" SERIAL NOT NULL,
        "prompt_id" integer NOT NULL,
        "benchmark_dataset_id" integer NOT NULL,
        "llm_model_id" integer NOT NULL,
        "score" real,
        "result_details" jsonb,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_evaluations_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "exports" (
        "id" SERIAL NOT NULL,
        "file_path" text NOT NULL,
        "format" character varying(50) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" integer NOT NULL,
        CONSTRAINT "CHK_exports_format" CHECK ("format" IN ('SQLite', 'dump')),
        CONSTRAINT "PK_exports_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "configs" (
        "id" SERIAL NOT NULL,
        "mode" character varying(50) NOT NULL,
        "settings_json" jsonb NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "CHK_configs_mode" CHECK ("mode" IN ('SaaS', 'Standalone')),
        CONSTRAINT "PK_configs_id" PRIMARY KEY ("id")
      )
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "users" ADD CONSTRAINT "FK_users_organization_id" 
      FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "prompts" ADD CONSTRAINT "FK_prompts_model_id" 
      FOREIGN KEY ("model_id") REFERENCES "llm_models"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "prompts" ADD CONSTRAINT "FK_prompts_created_by" 
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "benchmark_dataset" ADD CONSTRAINT "FK_benchmark_dataset_created_by" 
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "benchmark_dataset" ADD CONSTRAINT "FK_benchmark_dataset_organization_id" 
      FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "dataset_items" ADD CONSTRAINT "FK_dataset_items_dataset_id" 
      FOREIGN KEY ("dataset_id") REFERENCES "benchmark_dataset"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "evaluations" ADD CONSTRAINT "FK_evaluations_prompt_id" 
      FOREIGN KEY ("prompt_id") REFERENCES "prompts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "evaluations" ADD CONSTRAINT "FK_evaluations_benchmark_dataset_id" 
      FOREIGN KEY ("benchmark_dataset_id") REFERENCES "benchmark_dataset"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "evaluations" ADD CONSTRAINT "FK_evaluations_llm_model_id" 
      FOREIGN KEY ("llm_model_id") REFERENCES "llm_models"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "exports" ADD CONSTRAINT "FK_exports_created_by" 
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "exports" DROP CONSTRAINT "FK_exports_created_by"`);
    await queryRunner.query(`ALTER TABLE "evaluations" DROP CONSTRAINT "FK_evaluations_llm_model_id"`);
    await queryRunner.query(`ALTER TABLE "evaluations" DROP CONSTRAINT "FK_evaluations_benchmark_dataset_id"`);
    await queryRunner.query(`ALTER TABLE "evaluations" DROP CONSTRAINT "FK_evaluations_prompt_id"`);
    await queryRunner.query(`ALTER TABLE "dataset_items" DROP CONSTRAINT "FK_dataset_items_dataset_id"`);
    await queryRunner.query(`ALTER TABLE "benchmark_dataset" DROP CONSTRAINT "FK_benchmark_dataset_organization_id"`);
    await queryRunner.query(`ALTER TABLE "benchmark_dataset" DROP CONSTRAINT "FK_benchmark_dataset_created_by"`);
    await queryRunner.query(`ALTER TABLE "prompts" DROP CONSTRAINT "FK_prompts_created_by"`);
    await queryRunner.query(`ALTER TABLE "prompts" DROP CONSTRAINT "FK_prompts_model_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_users_organization_id"`);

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