import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { SuperAdminGuard } from './super-admin.guard';

function guardWithAllowlist(allowlist: string | undefined): SuperAdminGuard {
  return new SuperAdminGuard({ get: () => allowlist } as unknown as ConfigService);
}

function requestFrom(user: unknown): ExecutionContext {
  return { switchToHttp: () => ({ getRequest: () => ({ user }) }) } as unknown as ExecutionContext;
}

describe('SuperAdminGuard', () => {
  it('allows an allowlisted email, ignoring case and spaces', () => {
    const guard = guardWithAllowlist(' founder@labos.test , ops@labos.test');
    expect(guard.canActivate(requestFrom({ email: 'Founder@LabOS.test' }))).toBe(true);
  });

  it('refuses an email that is not on the allowlist', () => {
    const guard = guardWithAllowlist('founder@labos.test');
    expect(() => guard.canActivate(requestFrom({ email: 'owner@some-lab.test' }))).toThrow(ForbiddenException);
  });

  it('refuses everyone when the allowlist is empty or missing', () => {
    for (const allowlist of [undefined, '', ' , ']) {
      expect(() => guardWithAllowlist(allowlist).canActivate(requestFrom({ email: 'founder@labos.test' }))).toThrow(
        ForbiddenException,
      );
    }
  });

  it('refuses a lab user whose profile claims a SUPER_ADMIN role', () => {
    const guard = guardWithAllowlist('founder@labos.test');
    expect(() =>
      guard.canActivate(requestFrom({ email: 'owner@some-lab.test', profile: { role: 'SUPER_ADMIN' } })),
    ).toThrow(ForbiddenException);
  });

  it('refuses an unauthenticated request', () => {
    expect(() => guardWithAllowlist('founder@labos.test').canActivate(requestFrom(undefined))).toThrow(ForbiddenException);
  });
});
