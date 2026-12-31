import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWebsiteInquiriesTable1710000011001 implements MigrationInterface {
  name = 'CreateWebsiteInquiriesTable1710000011001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "website_inquiries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(120) NOT NULL,
        "lab_name" varchar(160) NOT NULL,
        "country" varchar(80) NOT NULL,
        "email" varchar(254) NOT NULL,
        "phone" varchar(30),
        "samples_per_day" smallint NOT NULL,
        "message" text,
        "answered_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "version" integer NOT NULL DEFAULT 1,
        CONSTRAINT "PK_website_inquiries_id" PRIMARY KEY ("id")
      );

      -- Later than CloseSupabaseDataApi, so it closes itself to Supabase's public web API.
      ALTER TABLE "website_inquiries" ENABLE ROW LEVEL SECURITY;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "website_inquiries";`);
  }
}
