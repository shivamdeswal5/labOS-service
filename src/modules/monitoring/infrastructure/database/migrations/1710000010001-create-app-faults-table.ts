import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAppFaultsTable1710000010001 implements MigrationInterface {
  name = 'CreateAppFaultsTable1710000010001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "app_faults" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "fingerprint" varchar(64) NOT NULL,
        "source" smallint NOT NULL,
        "message" text NOT NULL,
        "stack" text NOT NULL,
        "path" text NOT NULL,
        "browser" text,
        "lab_id" uuid,
        "times_seen" integer NOT NULL DEFAULT 1,
        "last_seen_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "resolved_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "version" integer NOT NULL DEFAULT 1,
        CONSTRAINT "PK_app_faults_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_app_faults_fingerprint" UNIQUE ("fingerprint")
      );

      -- Later than CloseSupabaseDataApi, so it closes itself to Supabase's public web API.
      ALTER TABLE "app_faults" ENABLE ROW LEVEL SECURITY;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "app_faults";`);
  }
}
