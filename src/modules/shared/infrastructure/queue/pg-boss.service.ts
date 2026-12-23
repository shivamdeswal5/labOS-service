import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PgBoss } from 'pg-boss';

export interface EnqueueJobOptions {
  priority?: number;
  startAfter?: number | string | Date;
  retryLimit?: number;
  retryDelay?: number;
  expireInSeconds?: number;
}

export const QUEUE_NAMES = {
  GENERATE_SUBSCRIPTION_INVOICE_PDF: 'generate-subscription-invoice-pdf',
} as const;

@Injectable()
export class PgBossService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PgBossService.name);
  private boss: PgBoss | null = null;
  private started = false;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const host = this.configService.get<string>('DATABASE_HOST', 'localhost');
    const port = Number(this.configService.get<number>('DATABASE_PORT', 5432));
    const user = this.configService.get<string>(
      'DATABASE_USERNAME',
      'postgres',
    );
    const password = this.configService.get<string>(
      'DATABASE_PASSWORD',
      'postgres',
    );
    const database = this.configService.get<string>(
      'DATABASE_NAME',
      'postgres',
    );
    const isSslRequired =
      this.configService.get<string>('NODE_ENV') === 'production' ||
      this.configService.get<string>('DATABASE_SSL') === 'true' ||
      this.configService.get<string>('DATABASE_HOST', '').includes('supabase');

    // No "degraded/noop mode": if the queue cannot start, the app must not start either.
    // Silently dropping jobs (e.g. customer GST invoices) is worse than a visible boot failure.
    this.boss = new PgBoss({
      host,
      port,
      user,
      password,
      database,
      ssl: isSslRequired ? { rejectUnauthorized: false } : false,
      max: 5,
    });

    this.boss.on('error', (error) => {
      this.logger.error(`pg-boss queue error: ${error.message}`);
    });

    await this.boss.start();
    this.started = true;
    this.logger.log('pg-boss background job queue initialized and started.');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.boss && this.started) {
      try {
        await this.boss.stop({ graceful: true, timeout: 5000 });
        this.logger.log('pg-boss background queue stopped gracefully.');
      } catch (error: any) {
        this.logger.error(`Error stopping pg-boss: ${error.message}`);
      }
    }
  }

  private requireBoss(): PgBoss {
    if (!this.boss || !this.started) {
      throw new Error('pg-boss queue is not started');
    }
    return this.boss;
  }

  /** Enqueue a job. Throws if it cannot be enqueued, so callers never log a job that was dropped. */
  async sendJob<T extends object>(
    name: string,
    data: T,
    options?: EnqueueJobOptions,
  ): Promise<string> {
    const jobId = await this.requireBoss().send(name, data, options);
    if (!jobId) {
      throw new Error(`pg-boss did not accept job [${name}]`);
    }
    return jobId;
  }

  async registerWorker<T extends object>(
    name: string,
    handler: (job: { id: string; name: string; data: T }) => Promise<void>,
  ): Promise<void> {
    const boss = this.requireBoss();
    await boss.createQueue(name);
    await boss.work(name, async (jobs: any) => {
      const jobList = Array.isArray(jobs) ? jobs : [jobs];
      for (const job of jobList) {
        try {
          await handler({
            id: job.id,
            name: job.name,
            data: job.data,
          });
        } catch (err: any) {
          this.logger.error(
            `Error processing job [${job.id}] in queue [${name}]: ${err.message}`,
            err.stack,
          );
          throw err;
        }
      }
    });
    this.logger.log(`Worker registered successfully for queue [${name}].`);
  }
}
