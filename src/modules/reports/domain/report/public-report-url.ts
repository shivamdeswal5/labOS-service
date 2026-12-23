/** Path of the patient-facing report page in labOS-app (`src/app/v/[token]`). */
export const PUBLIC_REPORT_PATH = '/v';

/**
 * The one place that builds the link patients open from a QR code, WhatsApp or SMS.
 * `appPublicUrl` is labOS-app's public base URL (setting APP_PUBLIC_URL).
 */
export function buildPublicReportUrl(appPublicUrl: string, shareToken: string): string {
  if (!shareToken) {
    throw new Error('Cannot build a public report link: the report has no share token');
  }
  return `${appPublicUrl.replace(/\/+$/, '')}${PUBLIC_REPORT_PATH}/${encodeURIComponent(shareToken)}`;
}
