import 'reflect-metadata';
import { PgBoss } from 'pg-boss';
import { Column, DataSource, Entity, PrimaryGeneratedColumn } from 'typeorm';
import {
  addTransactionalDataSource,
  initializeTransactionalContext,
  StorageDriver,
  Transactional,
} from 'typeorm-transactional';

/**
 * Proves the write pattern chosen in decision D2 against a real Postgres:
 * a row saved and a pg-boss job enqueued inside one @Transactional() method commit or roll back together.
 * Needs TEST_DATABASE_URL (a disposable database). Skipped when it is not set.
 */
const databaseUrl = process.env.TEST_DATABASE_URL;

@Entity({ name: 'tx_probe' })
class TxProbe {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  label: string;
}

describe.skipIf(!databaseUrl)('@Transactional with pg-boss jobs enqueued in the same transaction', () => {
  let dataSource: DataSource;
  let boss: PgBoss;
  const QUEUE = 'tx-probe-queue';
  // pg-boss keeps its schema between runs, so each run uses its own labels.
  const runId = Date.now().toString(36);

  class ProbeWriter {
    @Transactional()
    async saveAndEnqueue(label: string, failAfterEnqueue: boolean): Promise<void> {
      await dataSource.getRepository(TxProbe).save({ label });
      await boss.send(QUEUE, { label }, {
        db: { executeSql: async (text, values) => ({ rows: await dataSource.manager.query(text, values) }) },
      });
      if (failAfterEnqueue) {
        throw new Error('simulated failure after enqueue');
      }
    }
  }

  beforeAll(async () => {
    initializeTransactionalContext({ storageDriver: StorageDriver.AUTO });
    dataSource = addTransactionalDataSource(
      new DataSource({ type: 'postgres', url: databaseUrl, entities: [TxProbe], synchronize: true, dropSchema: true }),
    );
    await dataSource.initialize();
    boss = new PgBoss(databaseUrl!);
    await boss.start();
    await boss.createQueue(QUEUE);
  });

  afterAll(async () => {
    await boss?.stop({ graceful: false });
    await dataSource?.destroy();
  });

  async function jobCount(label: string): Promise<number> {
    const rows = await dataSource.query(`SELECT count(*)::int AS n FROM pgboss.job WHERE name = $1 AND data->>'label' = $2`, [QUEUE, label]);
    return rows[0].n;
  }

  it('commits the row and the job together', async () => {
    await new ProbeWriter().saveAndEnqueue(`committed-${runId}`, false);

    expect(await dataSource.getRepository(TxProbe).countBy({ label: `committed-${runId}` })).toBe(1);
    expect(await jobCount(`committed-${runId}`)).toBe(1);
  });

  it('rolls back the row and the job together', async () => {
    await expect(new ProbeWriter().saveAndEnqueue(`rolled-back-${runId}`, true)).rejects.toThrow('simulated failure');

    expect(await dataSource.getRepository(TxProbe).countBy({ label: `rolled-back-${runId}` })).toBe(0);
    expect(await jobCount(`rolled-back-${runId}`)).toBe(0);
  });
});
