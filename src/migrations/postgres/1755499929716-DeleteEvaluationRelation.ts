import { MigrationInterface, QueryRunner } from "typeorm";

export class DeleteEvaluationRelation1755499929716 implements MigrationInterface {
    name = 'DeleteEvaluationRelation1755499929716'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evaluations" DROP CONSTRAINT "FK_c7918553776335ea6824c6da87c"`);
        await queryRunner.query(`ALTER TABLE "evaluations" DROP COLUMN "benchmark_dataset_id"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evaluations" ADD "benchmark_dataset_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evaluations" ADD CONSTRAINT "FK_c7918553776335ea6824c6da87c" FOREIGN KEY ("benchmark_dataset_id") REFERENCES "benchmark_datasets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
