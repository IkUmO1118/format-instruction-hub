import { MigrationInterface, QueryRunner } from "typeorm";

export class DeletedEvaluation1755245460958 implements MigrationInterface {
    name = 'DeletedEvaluation1755245460958'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "prompts" ADD "benchmark_dataset_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "prompts" ADD CONSTRAINT "FK_0868109b9c218e5eec550a1e3ab" FOREIGN KEY ("benchmark_dataset_id") REFERENCES "benchmark_dataset"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "prompts" DROP CONSTRAINT "FK_0868109b9c218e5eec550a1e3ab"`);
        await queryRunner.query(`ALTER TABLE "prompts" DROP COLUMN "benchmark_dataset_id"`);
    }

}
