import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInvoicePaymentsTable1710000005004 implements MigrationInterface {
  name = 'CreateInvoicePaymentsTable1710000005004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "invoice_payments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "lab_id" uuid NOT NULL,
        "invoice_id" uuid NOT NULL,
        "amount" numeric(10,2) NOT NULL,
        "payment_method" smallint NOT NULL,
        "paid_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "taken_by" uuid,
        "note" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "version" integer NOT NULL DEFAULT 1,
        CONSTRAINT "PK_invoice_payments_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_invoice_payments_amount" CHECK ("amount" <> 0),
        CONSTRAINT "FK_invoice_payments_lab_id" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invoice_payments_invoice_id" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invoice_payments_taken_by" FOREIGN KEY ("taken_by") REFERENCES "profiles"("id") ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS "IDX_invoice_payments_invoice_id" ON "invoice_payments" ("invoice_id");
      CREATE INDEX IF NOT EXISTS "IDX_invoice_payments_lab_id_paid_at" ON "invoice_payments" ("lab_id", "paid_at");
      ALTER TABLE "invoice_payments" ENABLE ROW LEVEL SECURITY;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "invoice_payments";`);
  }
}
