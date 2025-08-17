import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdatePromptColumn1755440308316 implements MigrationInterface {
    name = 'UpdatePromptColumn1755440308316'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "prompts" DROP COLUMN "f1_score"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "prompts" ADD "f1_score" real`);
    }

}
