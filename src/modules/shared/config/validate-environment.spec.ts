import { validateEnvironment } from './validate-environment';

const COMPLETE = {
  NODE_ENV: 'production',
  DATABASE_HOST: 'db.internal',
  DATABASE_PASSWORD: 'a-long-one',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'publishable',
  SUPABASE_SERVICE_ROLE_KEY: 'secret',
  APP_PUBLIC_URL: 'https://app.example.com',
  CORS_ORIGIN: 'https://app.example.com',
  SUPER_ADMIN_EMAILS: 'founder@example.com',
};

describe('validateEnvironment', () => {
  it('accepts a complete production setup', () => {
    expect(validateEnvironment(COMPLETE)).toBe(COMPLETE);
  });

  it.each([
    [{ NODE_ENV: undefined }, 'NODE_ENV is not set'],
    [{ CORS_ORIGIN: '*' }, 'CORS_ORIGIN must name'],
    [{ DATABASE_PASSWORD: 'postgres' }, 'DATABASE_PASSWORD is the default'],
    [{ SUPABASE_SERVICE_ROLE_KEY: ' ' }, 'SUPABASE_SERVICE_ROLE_KEY is not set'],
    [{ NOTIFICATION_PROVIDER: 'whatsapp_cloud' }, 'WHATSAPP_API_TOKEN is not set'],
  ])('refuses %o', (change, message) => {
    expect(() => validateEnvironment({ ...COMPLETE, ...change })).toThrow(message);
  });

  it('never repeats a value in the message', () => {
    expect(() => validateEnvironment({ ...COMPLETE, NODE_ENV: '', SUPABASE_SERVICE_ROLE_KEY: 'my-secret' })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('my-secret') }),
    );
  });

  it('lets development use the default local password', () => {
    expect(() => validateEnvironment({ ...COMPLETE, NODE_ENV: 'development', DATABASE_PASSWORD: 'postgres', CORS_ORIGIN: '' })).not.toThrow();
  });
});
