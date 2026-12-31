import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  ISubscriptionRepository,
  SUBSCRIPTION_REPOSITORY_TOKEN,
} from '../../domain/subscription/interfaces/subscription-repository.interface';
import {
  IPlanRepository,
  PLAN_REPOSITORY_TOKEN,
} from '../../domain/plan/interfaces/plan-repository.interface';
import { EventsGateway } from 'src/modules/websockets/infrastructure/gateways/events.gateway';
import { RealtimeRoomBuilder } from 'src/modules/websockets/contracts/realtime-room.builder';
import { RealtimeChannelEnum } from 'src/modules/websockets/contracts/enums/realtime-channel.enum';
import { EventMessage } from 'src/modules/websockets/contracts/event-message.interface';
import { AdminExtendTrialCommand } from './admin-extend-trial.command';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { newTrial } from '../../domain/subscription/new-trial';
import { SubscriptionStatusEnum, PlanSlugEnum } from '../../domain/enums/platform-billing.enums';
import { SubscriptionNotFoundException } from '../../domain/exceptions/platform-billing.exceptions';

export interface AdminExtendTrialResult {
  success: boolean;
  labId: string;
  previousTrialEnd: string;
  newTrialEnd: string;
  daysAdded: number;
  status: SubscriptionStatusEnum;
}

@Injectable()
export class AdminExtendTrialHandler {
  private readonly logger = new Logger(AdminExtendTrialHandler.name);

  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY_TOKEN)
    private readonly subscriptionRepo: ISubscriptionRepository,
    @Inject(PLAN_REPOSITORY_TOKEN)
    private readonly planRepo: IPlanRepository,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN)
    private readonly adminActions: IAdminActionRepository,
    private readonly eventsGateway: EventsGateway,
  ) {}

  async execute(command: AdminExtendTrialCommand): Promise<AdminExtendTrialResult> {
    const { labId, dto, adminEmail } = command;
    const subscription = await this.subscriptionRepo.findByLabId(labId);
    if (!subscription) return this.startTrial(command);

    const now = new Date();
    const currentTrialEnd = subscription.trialEnd ? new Date(subscription.trialEnd) : now;
    const baseDate = currentTrialEnd.getTime() > now.getTime() ? currentTrialEnd : now;
    const newTrialEnd = new Date(baseDate.getTime() + dto.days * 24 * 60 * 60 * 1000);

    const previousTrialEnd = currentTrialEnd.toISOString();
    subscription.trialEnd = newTrialEnd;

    // If subscription was LOCKED, GRACE_PERIOD, or CANCELED, return to TRIALING
    if (
      subscription.status === SubscriptionStatusEnum.LOCKED ||
      subscription.status === SubscriptionStatusEnum.GRACE_PERIOD ||
      subscription.status === SubscriptionStatusEnum.CANCELED
    ) {
      subscription.status = SubscriptionStatusEnum.TRIALING;
    }

    await this.subscriptionRepo.save(subscription);

    // Broadcast realtime event
    try {
      const realtimeMessage: EventMessage = {
        channels: [RealtimeRoomBuilder.lab(labId)],
        event: RealtimeChannelEnum.SUBSCRIPTION_UPDATED,
        timestamp: new Date().toISOString(),
        traceId: randomUUID(),
        payload: {
          labId,
          trialEnd: newTrialEnd.toISOString(),
          status: subscription.status,
          extendedBy: adminEmail,
        },
      };
      this.eventsGateway.publishToClients(realtimeMessage);
    } catch (wsErr: any) {
      this.logger.warn(`Failed to broadcast trial extension: ${wsErr.message}`);
    }

    await this.recordExtension(command);

    return {
      success: true,
      labId,
      previousTrialEnd,
      newTrialEnd: newTrialEnd.toISOString(),
      daysAdded: dto.days,
      status: subscription.status,
    };
  }

  /** The lab was made while its trial could not be started. The days asked for are then its whole trial. */
  private async startTrial(command: AdminExtendTrialCommand): Promise<AdminExtendTrialResult> {
    const { labId, dto } = command;
    const plan = await this.planRepo.findBySlug(PlanSlugEnum.STARTER);
    if (!plan) throw new SubscriptionNotFoundException(labId);

    const trial = await this.subscriptionRepo.save(
      this.subscriptionRepo.create(newTrial({ labId, planId: plan.id, days: dto.days })),
    );
    await this.recordExtension(command);
    return {
      success: true,
      labId,
      previousTrialEnd: trial.trialStart.toISOString(),
      newTrialEnd: trial.trialEnd.toISOString(),
      daysAdded: dto.days,
      status: trial.status,
    };
  }

  private async recordExtension({ labId, dto, adminEmail }: AdminExtendTrialCommand): Promise<void> {
    await this.adminActions.record({
      action: AdminActionEnum.TRIAL_EXTENDED,
      labId,
      adminEmail,
      detail: [`${dto.days} more days`, dto.reason].filter(Boolean).join('. '),
    });
  }
}
