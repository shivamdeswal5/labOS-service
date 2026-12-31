import { Inject, Injectable, Logger } from '@nestjs/common';
import { GetTenantSubscriptionQuery } from './get-tenant-subscription.query';
import { TenantSubscriptionResponseDto } from './get-tenant-subscription.dto';
import {
  ISubscriptionRepository,
  SUBSCRIPTION_REPOSITORY_TOKEN,
} from '../../domain/subscription/interfaces/subscription-repository.interface';
import {
  IPlanRepository,
  PLAN_REPOSITORY_TOKEN,
} from '../../domain/plan/interfaces/plan-repository.interface';
import { PlanSlugEnum } from '../../domain/enums/platform-billing.enums';
import { daysRemaining } from '../../domain/subscription/days-remaining';
import { newTrial } from '../../domain/subscription/new-trial';

@Injectable()
export class GetTenantSubscriptionHandler {
  private readonly logger = new Logger(GetTenantSubscriptionHandler.name);

  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY_TOKEN)
    private readonly subRepo: ISubscriptionRepository,
    @Inject(PLAN_REPOSITORY_TOKEN)
    private readonly planRepo: IPlanRepository,
  ) {}

  async execute(query: GetTenantSubscriptionQuery): Promise<TenantSubscriptionResponseDto> {
    let subscription = await this.subRepo.findByLabId(query.labId);

    // The trial is normally started when the lab is made. If that failed, it starts when the lab first opens the app.
    if (!subscription) {
      const plan = await this.planRepo.findBySlug(PlanSlugEnum.STARTER);
      if (plan) {
        this.logger.warn(`Lab ${query.labId} had no subscription. A trial was started.`);
        subscription = await this.subRepo.save(this.subRepo.create(newTrial({ labId: query.labId, planId: plan.id })));
        subscription.plan = plan;
      }
    }

    return TenantSubscriptionResponseDto.from(subscription, daysRemaining(subscription));
  }
}
