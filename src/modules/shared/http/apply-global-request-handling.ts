import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { AllExceptionsFilter, type FaultListener } from 'src/modules/shared/filters/all-exception.filter';

/**
 * Request validation and error-to-response mapping shared by the running app (main.ts) and controller tests,
 * so tests exercise exactly the HTTP behaviour that production has.
 */
export function applyGlobalRequestHandling(app: INestApplication, onFault?: FaultListener): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter(onFault));
}
