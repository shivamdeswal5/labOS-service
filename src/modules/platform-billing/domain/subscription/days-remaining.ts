import type { TenantSubscription } from '../entities/tenant-subscription.entity';
import { SubscriptionStatusEnum } from '../enums/platform-billing.enums';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days left of the paid period, or of the trial for a lab that has not paid yet. */
export function daysRemaining(subscription: TenantSubscription | null, now = new Date()): number {
  const end = subscription?.status === SubscriptionStatusEnum.ACTIVE ? subscription.currentPeriodEnd : subscription?.trialEnd;
  return end ? Math.max(0, Math.ceil((new Date(end).getTime() - now.getTime()) / DAY_MS)) : 0;
}
