import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  ISubscriptionRepository,
  SUBSCRIPTION_REPOSITORY_TOKEN,
} from '../../domain/subscription/interfaces/subscription-repository.interface';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { EventsGateway } from 'src/modules/websockets/infrastructure/gateways/events.gateway';
import { RealtimeRoomBuilder } from 'src/modules/websockets/contracts/realtime-room.builder';
import { RealtimeChannelEnum } from 'src/modules/websockets/contracts/enums/realtime-channel.enum';
import { EventMessage } from 'src/modules/websockets/contracts/event-message.interface';
import { TenantSubscription } from '../../domain/entities/tenant-subscription.entity';
import { AdminToggleTenantStatusCommand } from './admin-toggle-tenant-status.command';
import { SubscriptionStatusEnum } from '../../domain/enums/platform-billing.enums';
import { SubscriptionNotFoundException } from '../../domain/exceptions/platform-billing.exceptions';

export interface AdminToggleTenantStatusResult {
  success: boolean;
  labId: string;
  previousStatus: string;
  newStatus: string;
  updatedAt: string;
}

/** A paid period starts later than the trial did; until then the two starts are the same moment. */
function isUnpaidTrial({ trialStart, trialEnd, currentPeriodStart }: TenantSubscription): boolean {
  if (!trialStart || !trialEnd || !currentPeriodStart) return false;
  const start = new Date(trialStart).getTime();
  return new Date(trialEnd).getTime() > start && new Date(currentPeriodStart).getTime() === start;
}

@Injectable()
export class AdminToggleTenantStatusHandler {
  private readonly logger = new Logger(AdminToggleTenantStatusHandler.name);

  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY_TOKEN)
    private readonly subscriptionRepo: ISubscriptionRepository,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN)
    private readonly adminActions: IAdminActionRepository,
    private readonly eventsGateway: EventsGateway,
  ) {}

  async execute(command: AdminToggleTenantStatusCommand): Promise<AdminToggleTenantStatusResult> {
    const { labId, dto, adminEmail } = command;
    const subscription = await this.subscriptionRepo.findByLabId(labId);
    if (!subscription) throw new SubscriptionNotFoundException(labId);

    const previousStatus = subscription.status;
    // A lab still on its trial resumes as a trial: ACTIVE would count it as a paying customer.
    const targetStatus =
      dto.status === 'ACTIVE' && isUnpaidTrial(subscription)
        ? SubscriptionStatusEnum.TRIALING
        : (dto.status as SubscriptionStatusEnum);

    subscription.status = targetStatus;
    await this.subscriptionRepo.save(subscription);

    // Broadcast realtime event to lab workstation
    try {
      const channel =
        targetStatus === SubscriptionStatusEnum.SUSPENDED || targetStatus === SubscriptionStatusEnum.LOCKED
          ? RealtimeChannelEnum.SUBSCRIPTION_LOCKED
          : RealtimeChannelEnum.SUBSCRIPTION_UPDATED;

      const realtimeMessage: EventMessage = {
        channels: [RealtimeRoomBuilder.lab(labId)],
        event: channel,
        timestamp: new Date().toISOString(),
        traceId: randomUUID(),
        payload: {
          labId,
          status: targetStatus,
          reason: dto.reason || 'Administrative status change',
          updatedBy: adminEmail,
        },
      };
      this.eventsGateway.publishToClients(realtimeMessage);
    } catch (wsErr: any) {
      this.logger.warn(`Failed to broadcast tenant status toggle: ${wsErr.message}`);
    }

    await this.adminActions.record({
      action: dto.status === 'ACTIVE' ? AdminActionEnum.LAB_RESUMED : AdminActionEnum.LAB_PAUSED,
      labId,
      adminEmail,
      detail: dto.reason,
    });

    return {
      success: true,
      labId,
      previousStatus,
      newStatus: targetStatus,
      updatedAt: new Date().toISOString(),
    };
  }
}
