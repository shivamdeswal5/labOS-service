import type { ConfigService } from '@nestjs/config';
import { StaffEmailAlreadyRegisteredException } from 'src/modules/labs/domain/profile/exceptions/staff-email-already-registered.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { ExternalServiceUnavailableException } from 'src/modules/shared/domain/exceptions/external-service-unavailable.exception';
import type { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';
import { StaffAccountService } from './staff-account.service';

describe('StaffAccountService', () => {
  const admin = { generateLink: vi.fn(), getUserById: vi.fn(), deleteUser: vi.fn(), updateUserById: vi.fn() };
  const supabase = { getClient: () => ({ auth: { admin } }) } as unknown as SupabaseService;
  const config = { get: (key: string) => (key === 'APP_PUBLIC_URL' ? 'https://app.example.test' : undefined) } as unknown as ConfigService;
  const service = new StaffAccountService(supabase, config);

  beforeEach(() => vi.clearAllMocks());

  it('creates an invited account and returns a link to our callback that leads to choosing a password', async () => {
    admin.generateLink.mockResolvedValue({ data: { user: { id: 'user-1' }, properties: { hashed_token: 'hash/1' } }, error: null });

    const account = await service.createInvitedAccount('tech@lab.test');

    expect(admin.generateLink).toHaveBeenCalledWith({ type: 'invite', email: 'tech@lab.test' });
    expect(account.userId).toBe('user-1');
    const link = new URL(account.inviteLink);
    expect(link.origin + link.pathname).toBe('https://app.example.test/auth/callback');
    expect(link.searchParams.get('token_hash')).toBe('hash/1');
    expect(link.searchParams.get('type')).toBe('invite');
    expect(link.searchParams.get('next')).toBe('/auth/set-password');
  });

  it('reports an email that already has an account as a conflict', async () => {
    admin.generateLink.mockResolvedValue({ data: {}, error: { code: 'email_exists', message: 'exists' } });

    await expect(service.createInvitedAccount('owner@lab.test')).rejects.toBeInstanceOf(StaffEmailAlreadyRegisteredException);
  });

  it('reports any other Supabase failure as unavailable, without leaking its message', async () => {
    admin.generateLink.mockResolvedValue({ data: {}, error: { code: 'unexpected_failure', message: 'internal detail' } });

    await expect(service.createInvitedAccount('tech@lab.test')).rejects.toThrow(ExternalServiceUnavailableException);
    await expect(service.createInvitedAccount('tech@lab.test')).rejects.not.toThrow(/internal detail/);
  });

  it('stops and allows signing in; only a failed "allow" reaches the owner', async () => {
    admin.updateUserById.mockResolvedValue({ error: null });
    await service.setSignInAllowed('user-1', false);
    await service.setSignInAllowed('user-1', true);
    expect(admin.updateUserById.mock.calls.map(([, change]) => change)).toEqual([{ ban_duration: '876000h' }, { ban_duration: 'none' }]);

    admin.updateUserById.mockResolvedValue({ error: { message: 'down' } });
    await expect(service.setSignInAllowed('user-1', false)).resolves.toBeUndefined();
    await expect(service.setSignInAllowed('user-1', true)).rejects.toThrow(ExternalServiceUnavailableException);
  });

  it('creates a fresh sign-in link for an existing account', async () => {
    admin.getUserById.mockResolvedValue({ data: { user: { email: 'tech@lab.test' } }, error: null });
    admin.generateLink.mockResolvedValue({ data: { properties: { hashed_token: 'hash-2' } }, error: null });

    const link = new URL(await service.createSignInLink('user-1'));

    expect(admin.generateLink).toHaveBeenCalledWith({ type: 'magiclink', email: 'tech@lab.test' });
    expect(link.searchParams.get('type')).toBe('magiclink');
    expect(link.searchParams.get('next')).toBe('/auth/set-password');
  });

  it('fails with not found when the account no longer exists', async () => {
    admin.getUserById.mockResolvedValue({ data: { user: null }, error: { message: 'User not found' } });

    await expect(service.createSignInLink('missing')).rejects.toBeInstanceOf(EntityNotFoundException);
    expect(admin.generateLink).not.toHaveBeenCalled();
  });
});
