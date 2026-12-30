import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { IProfileRepository } from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import type { SupabaseService } from '../infrastructure/supabase/supabase.service';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  const profiles = { findById: vi.fn() };
  const guard = new AuthGuard(
    { getAllAndOverride: () => false } as unknown as Reflector,
    { getUserFromToken: () => Promise.resolve({ id: 'user-1', email: 'a@lab.test' }) } as unknown as SupabaseService,
    profiles as unknown as IProfileRepository,
  );
  const request: { headers: object; user?: unknown } = { headers: { authorization: 'Bearer token' } };
  const context = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;

  beforeEach(() => delete request.user);

  it('lets in someone who works in the lab', async () => {
    profiles.findById.mockResolvedValue({ labId: 'lab-1', removedAt: null });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toMatchObject({ id: 'user-1', labId: 'lab-1' });
  });

  it('refuses someone removed from the lab on every request, even with a token that still works', async () => {
    profiles.findById.mockResolvedValue({ labId: 'lab-1', removedAt: new Date() });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
    expect(request.user).toBeUndefined();
  });
});
