import { MigrationInterface, QueryRunner } from "typeorm";

export class DropEvaluationTable1755246274000 implements MigrationInterface {
    name = 'DropEvaluationTable1755246274000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints first if they exist
        await queryRunner.query(`DROP TABLE IF EXISTS "evaluations"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Recreate the evaluations table if needed to rollback
        await queryRunner.query(`CREATE TABLE "evaluations" (
            "id" SERIAL NOT NULL,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_evaluations" PRIMARY KEY ("id")
        )`);
    }
}