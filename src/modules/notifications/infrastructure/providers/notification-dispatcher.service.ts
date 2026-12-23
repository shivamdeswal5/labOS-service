import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  INotificationProvider,
  SendNotificationPayload,
  SendNotificationResult,
} from './interfaces/notification-provider.interface';
import { WhatsAppCloudProvider } from './whatsapp-cloud.provider';

/** Sends through the provider named in NOTIFICATION_PROVIDER ("whatsapp_cloud"), or refuses when none is set. */
@Injectable()
export class NotificationDispatcherService implements INotificationProvider {
  private readonly logger = new Logger(NotificationDispatcherService.name);
  readonly name = 'dispatcher';

  constructor(
    private readonly configService: ConfigService,
    private readonly whatsAppCloudProvider: WhatsAppCloudProvider,
  ) {}

  isConfigured(): boolean {
    return this.configService.get<string>('NOTIFICATION_PROVIDER') === 'whatsapp_cloud';
  }

  async send(payload: SendNotificationPayload): Promise<SendNotificationResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: 'none',
        error: 'Automatic messages are not set up. Use the WhatsApp button to send it yourself.',
      };
    }

    const result = await this.whatsAppCloudProvider.send(payload);
    if (!result.success) {
      // Report the failure as it is: staff must see that the patient did not get the message.
      this.logger.warn(`WhatsApp provider failed: ${result.error}`);
    }
    return result;
  }
}
