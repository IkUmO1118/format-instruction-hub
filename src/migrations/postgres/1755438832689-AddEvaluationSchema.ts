import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEvaluationSchema1755438832689 implements MigrationInterface {
  name = 'AddEvaluationSchema1755438832689';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "evaluations" ("id" SERIAL NOT NULL, "f1_score" double precision NOT NULL, "is_latest" boolean NOT NULL DEFAULT true, "evaluated_at" TIMESTAMP NOT NULL DEFAULT now(), "model_id" integer NOT NULL, "benchmark_dataset_id" integer NOT NULL, "prompt_id" integer NOT NULL, CONSTRAINT "PK_f683b433eba0e6dae7e19b29e29" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(
      `ALTER TABLE "evaluations" ADD CONSTRAINT "FK_016748b9b2df8aad589bb5a50a1" FOREIGN KEY ("model_id") REFERENCES "llm_models"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE "evaluations" ADD CONSTRAINT "FK_c7918553776335ea6824c6da87c" FOREIGN KEY ("benchmark_dataset_id") REFERENCES "benchmark_datasets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE "evaluations" ADD CONSTRAINT "FK_dbe58d931e40e0872b93c778d15" FOREIGN KEY ("prompt_id") REFERENCES "prompts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "evaluations" DROP CONSTRAINT "FK_dbe58d931e40e0872b93c778d15"`
    );
    await queryRunner.query(
      `ALTER TABLE "evaluations" DROP CONSTRAINT "FK_c7918553776335ea6824c6da87c"`
    );
    await queryRunner.query(
      `ALTER TABLE "evaluations" DROP CONSTRAINT "FK_016748b9b2df8aad589bb5a50a1"`
    );
    await queryRunner.query(`DROP TABLE "evaluations"`);
  }
}
