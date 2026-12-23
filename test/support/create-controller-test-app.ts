import type { INestApplication, Provider, Type } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { RolesGuard } from 'src/modules/shared/guards/roles.guard';
import { applyGlobalRequestHandling } from 'src/modules/shared/http/apply-global-request-handling';

interface ControllerTestAppOptions {
  controllers: Type<unknown>[];
  /** Usually the feature's handler, replaced by a mock: `{ provide: XHandler, useValue: { execute: vi.fn() } }`. */
  providers: Provider[];
  /** The signed-in user. JWT verification is skipped; role checks still run through the real RolesGuard. */
  user?: AuthenticatedUser;
}

/**
 * A Nest app containing only the controllers under test, with production validation, error mapping and
 * role checks, so a test asserts the real HTTP contract: status code and JSON body.
 */
export async function createControllerTestApp(options: ControllerTestAppOptions): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    controllers: options.controllers,
    providers: [...options.providers, { provide: APP_GUARD, useClass: RolesGuard }],
  }).compile();

  const app = moduleRef.createNestApplication({ logger: false });
  if (options.user) {
    const user = options.user;
    app.use((request: Request & { user?: AuthenticatedUser }, _response: Response, next: NextFunction) => {
      request.user = user;
      next();
    });
  }
  applyGlobalRequestHandling(app);
  await app.init();
  return app;
}
