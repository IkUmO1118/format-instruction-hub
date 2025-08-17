import { MigrationInterface, QueryRunner } from "typeorm";

export class ChangeDatasetItemsToOneToOne1755410033835 implements MigrationInterface {
    name = 'ChangeDatasetItemsToOneToOne1755410033835'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dataset_items" DROP CONSTRAINT "FK_a918413f4732da3ac8fa7837a48"`);
        await queryRunner.query(`ALTER TABLE "dataset_items" ADD CONSTRAINT "UQ_a918413f4732da3ac8fa7837a48" UNIQUE ("dataset_id")`);
        await queryRunner.query(`ALTER TABLE "dataset_items" ADD CONSTRAINT "FK_a918413f4732da3ac8fa7837a48" FOREIGN KEY ("dataset_id") REFERENCES "benchmark_dataset"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dataset_items" DROP CONSTRAINT "FK_a918413f4732da3ac8fa7837a48"`);
        await queryRunner.query(`ALTER TABLE "dataset_items" DROP CONSTRAINT "UQ_a918413f4732da3ac8fa7837a48"`);
        await queryRunner.query(`ALTER TABLE "dataset_items" ADD CONSTRAINT "FK_a918413f4732da3ac8fa7837a48" FOREIGN KEY ("dataset_id") REFERENCES "benchmark_dataset"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
