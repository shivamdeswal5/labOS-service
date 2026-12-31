import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAdminActionsTable1710000010002 implements MigrationInterface {
  name = 'CreateAdminActionsTable1710000010002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "admin_actions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "action" varchar(40) NOT NULL,
        "lab_id" uuid,
        "admin_email" text NOT NULL,
        "detail" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_admin_actions_id" PRIMARY KEY ("id")
      );
      CREATE INDEX "IDX_admin_actions_lab_id_created_at" ON "admin_actions" ("lab_id", "created_at" DESC);

      -- Later than CloseSupabaseDataApi, so it closes itself to Supabase's public web API.
      ALTER TABLE "admin_actions" ENABLE ROW LEVEL SECURITY;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "admin_actions";`);
  }
}
