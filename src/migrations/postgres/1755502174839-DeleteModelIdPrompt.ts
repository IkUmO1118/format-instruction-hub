import { MigrationInterface, QueryRunner } from "typeorm";

export class DeleteModelIdPrompt1755502174839 implements MigrationInterface {
    name = 'DeleteModelIdPrompt1755502174839'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "prompts" DROP CONSTRAINT "FK_c67465f3387e1d480c52b6f146f"`);
        await queryRunner.query(`ALTER TABLE "prompts" DROP COLUMN "model_id"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "prompts" ADD "model_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "prompts" ADD CONSTRAINT "FK_c67465f3387e1d480c52b6f146f" FOREIGN KEY ("model_id") REFERENCES "llm_models"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
