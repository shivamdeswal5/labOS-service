import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Supabase serves every table in `public` over its own web API, and the key for it is public. Pathiq does not use that
 * API: the apps talk only to this backend, which connects as the table owner and is not affected by these rules.
 * Runs last, so it covers every table before it. Tables added later get no public access either (default privileges),
 * but must enable row level security in their own migration.
 */
export class CloseSupabaseDataApi1710000009001 implements MigrationInterface {
  name = 'CloseSupabaseDataApi1710000009001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      DECLARE item record;
      BEGIN
        FOR item IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
          EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', item.tablename);
        END LOOP;

        -- These roles exist only on Supabase, not on a plain Postgres.
        FOR item IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
          EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', item.rolname);
          EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', item.rolname);
          EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', item.rolname);
          EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', item.rolname);
        END LOOP;
      END $$;
    `);
  }

  /** Deliberately empty: undoing a migration must never reopen patient data to the internet. */
  public async down(): Promise<void> {}
}
