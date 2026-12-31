import type { TenantSubscription } from '../entities/tenant-subscription.entity';
import { BillingCycleEnum, SubscriptionStatusEnum } from '../enums/platform-billing.enums';

export const TRIAL_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

interface NewTrial {
  labId: string;
  planId: string;
  billingCycle?: BillingCycleEnum;
  days?: number;
}

/** The free trial every lab starts with, the same however the lab was made. */
export function newTrial({ labId, planId, billingCycle = BillingCycleEnum.MONTHLY, days = TRIAL_DAYS }: NewTrial): Partial<TenantSubscription> {
  const now = new Date();
  const trialEnd = new Date(now.getTime() + days * DAY_MS);
  return {
    labId,
    planId,
    billingCycle,
    status: SubscriptionStatusEnum.TRIALING,
    trialStart: now,
    trialEnd,
    // The same moment as the trial: that is how an unpaid trial is told from a paid period later.
    currentPeriodStart: now,
    currentPeriodEnd: trialEnd,
    gracePeriodEnd: null,
  };
}
