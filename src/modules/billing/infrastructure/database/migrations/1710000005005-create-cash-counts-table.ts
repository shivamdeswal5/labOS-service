import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCashCountsTable1710000005005 implements MigrationInterface {
  name = 'CreateCashCountsTable1710000005005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "cash_counts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "lab_id" uuid NOT NULL,
        "counted_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "counted_by" uuid,
        "opening_amount" numeric(10,2) NOT NULL,
        "expected_amount" numeric(10,2) NOT NULL,
        "counted_amount" numeric(10,2) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "version" integer NOT NULL DEFAULT 1,
        CONSTRAINT "PK_cash_counts_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_cash_counts_amounts" CHECK ("opening_amount" >= 0 AND "counted_amount" >= 0),
        CONSTRAINT "FK_cash_counts_lab_id" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_cash_counts_counted_by" FOREIGN KEY ("counted_by") REFERENCES "profiles"("id") ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS "IDX_cash_counts_lab_id_counted_at" ON "cash_counts" ("lab_id", "counted_at");
      ALTER TABLE "cash_counts" ENABLE ROW LEVEL SECURITY;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "cash_counts";`);
  }
}
