import { describe, it, expect } from 'vitest';
import { buildPublicReportUrl } from './public-report-url';

describe('buildPublicReportUrl', () => {
  it('points at the labOS-app patient page, not an API route', () => {
    expect(buildPublicReportUrl('https://app.example.com', 'abc123')).toBe('https://app.example.com/v/abc123');
  });

  it('tolerates a trailing slash on the base URL', () => {
    expect(buildPublicReportUrl('https://app.example.com/', 'abc123')).toBe('https://app.example.com/v/abc123');
  });

  it('refuses to build a link without a share token', () => {
    expect(() => buildPublicReportUrl('https://app.example.com', '')).toThrow();
  });
});
