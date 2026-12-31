import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CleanFault } from '../../domain/app-fault/clean-fault';

const TIMEOUT_MS = 5000;

/** Sends a short message to our own team chat (Slack or Google Chat webhook). Without the setting it does nothing. */
@Injectable()
export class FaultAlertService {
  constructor(private readonly config: ConfigService) {}

  async send({ source, message, path }: CleanFault): Promise<void> {
    const url = this.config.get<string>('FAULT_ALERT_WEBHOOK_URL');
    if (!url) return;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: `Pathiq fault in ${source} at ${path}: ${message}` }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`The fault alert was refused with status ${response.status}`);
  }
}
