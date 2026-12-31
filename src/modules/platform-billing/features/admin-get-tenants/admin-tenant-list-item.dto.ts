import type { BillingCycleEnum, PlanSlugEnum, SubscriptionStatusEnum } from '../../domain/enums/platform-billing.enums';

export class AdminTenantListItemDto {
  labId: string;
  labName: string;
  city: string;
  phone: string | null;
  createdAt: Date;

  ownerName: string | null;
  ownerEmail: string | null;
  /** Null when the owner has never signed in. */
  ownerLastSignInAt: string | null;

  /** NO_PLAN: neither a trial nor a plan was started yet. The dates and the plan are then null too. */
  status: SubscriptionStatusEnum | 'NO_PLAN';
  planSlug: PlanSlugEnum | null;
  planName: string | null;
  billingCycle: BillingCycleEnum | null;
  /** What the plan costs now for a month or a year, as `billingCycle` says. A lab on trial does not pay it yet. */
  priceInr: number | null;
  trialEnd: Date | null;
  currentPeriodEnd: Date | null;
  gracePeriodEnd: Date | null;
  daysRemaining: number;

  /** Everything the lab ever paid us. */
  paidTotalInr: number;

  samplesThisMonth: number;
  samplesTotal: number;
  lastSampleAt: Date | null;
  staffCount: number;
  /** Null: the plan has no limit. */
  maxSamplesPerMonth: number | null;
  maxStaff: number | null;
}
