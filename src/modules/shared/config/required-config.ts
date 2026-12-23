import { ConfigService } from '@nestjs/config';

/**
 * Read a setting that has no safe default. Missing means misconfigured: fail loudly instead of
 * silently using a placeholder (for example, printing someone else's domain in a patient QR code).
 */
export function getRequiredConfig(configService: ConfigService, key: string): string {
  const value = configService.get<string>(key);
  if (!value || value.trim().length === 0) {
    throw new Error(`Required setting ${key} is not configured`);
  }
  return value.trim();
}
