import type { ConfigService } from '@nestjs/config';
import { NotificationChannelEnum } from 'src/modules/notifications/domain/notification/enums/notification-channel.enum';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import type { WhatsAppCloudProvider } from './whatsapp-cloud.provider';

describe('NotificationDispatcherService', () => {
  const whatsAppProvider = { send: vi.fn() };
  const message = {
    to: '+910000000000',
    recipientName: 'Asha',
    channel: NotificationChannelEnum.WHATSAPP,
    message: 'Your report is ready',
  };
  const aDispatcher = (provider: string | undefined) =>
    new NotificationDispatcherService(
      { get: () => provider } as unknown as ConfigService,
      whatsAppProvider as unknown as WhatsAppCloudProvider,
    );

  beforeEach(() => vi.clearAllMocks());

  it('reports a failed WhatsApp message as failed, never as sent', async () => {
    const failure = { success: false, provider: 'whatsapp_cloud', error: 'Invalid number' };
    whatsAppProvider.send.mockResolvedValue(failure);

    await expect(aDispatcher('whatsapp_cloud').send(message)).resolves.toEqual(failure);
  });

  it.each([undefined, 'mock'])('sends nothing and says so when the provider is %s', async (provider) => {
    const dispatcher = aDispatcher(provider);

    const result = await dispatcher.send(message);

    expect(dispatcher.isConfigured()).toBe(false);
    expect(result.success).toBe(false);
    expect(whatsAppProvider.send).not.toHaveBeenCalled();
  });
});
