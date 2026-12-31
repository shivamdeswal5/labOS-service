const ALWAYS_REQUIRED = [
  'NODE_ENV',
  'DATABASE_HOST',
  'DATABASE_PASSWORD',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'APP_PUBLIC_URL',
];

/**
 * Runs before the app starts. A missing setting stops it here, with its name, instead of leaving an unsafe
 * default (any website may call the API, database password "postgres") that nobody notices.
 */
export function validateEnvironment(env: Record<string, unknown>): Record<string, unknown> {
  const read = (key: string) => String(env[key] ?? '').trim();
  const isProduction = read('NODE_ENV') === 'production';

  const problems = [...ALWAYS_REQUIRED, ...(isProduction ? ['CORS_ORIGIN', 'SUPER_ADMIN_EMAILS'] : [])]
    .filter((key) => !read(key))
    .map((key) => `${key} is not set`);
  if (isProduction && read('CORS_ORIGIN').includes('*')) {
    problems.push('CORS_ORIGIN must name the allowed websites, not "*"');
  }
  if (isProduction && read('DATABASE_PASSWORD') === 'postgres') {
    problems.push('DATABASE_PASSWORD is the default one');
  }
  if (read('NOTIFICATION_PROVIDER') === 'whatsapp_cloud') {
    problems.push(...['WHATSAPP_API_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'].filter((key) => !read(key)).map((key) => `${key} is not set`));
  }

  if (problems.length > 0) {
    throw new Error(`Pathiq cannot start: ${problems.join('; ')}`);
  }
  return env;
}
