import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateUserRole1755225750416 implements MigrationInterface {
    name = 'UpdateUserRole1755225750416'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "CHK_896dceabe7e9667e425339854f"`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "CHK_bb974732e4b35a45ba73c1dcdd" CHECK ("role" IN ('admin', 'user'))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "CHK_bb974732e4b35a45ba73c1dcdd"`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "CHK_896dceabe7e9667e425339854f" CHECK (((role)::text = ANY ((ARRAY['admin'::character varying, 'general'::character varying, 'corporate'::character varying])::text[])))`);
    }

}
