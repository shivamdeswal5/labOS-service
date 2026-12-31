import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { FaultSourceEnum } from 'src/modules/monitoring/domain/app-fault/enums/fault-source.enum';
import { RecordFaultHandler } from 'src/modules/monitoring/features/record-fault/record-fault.handler';
import { applyGlobalRequestHandling } from 'src/modules/shared/http/apply-global-request-handling';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const logger = app.get(Logger);
  app.useLogger(logger);

  app.use(helmet());

  const corsOrigin = configService.get<string>('CORS_ORIGIN') || 'http://localhost:3000';
  app.enableCors({
    origin: corsOrigin.includes(',') ? corsOrigin.split(',') : corsOrigin,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  const prefix = configService.get<string>('API_PREFIX', 'api/v1');
  app.setGlobalPrefix(prefix);

  const recordFault = app.get(RecordFaultHandler, { strict: false });
  applyGlobalRequestHandling(app, ({ error, ...where }) => {
    void recordFault.execute({ ...where, source: FaultSourceEnum.API, message: error.message, stack: error.stack });
  });

  app.enableShutdownHooks();

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
  logger.log(`Pathiq Service running on port ${port} with prefix /${prefix}`);
}
void bootstrap();
