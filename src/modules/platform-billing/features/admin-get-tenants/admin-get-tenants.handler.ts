import { Inject, Injectable } from '@nestjs/common';
import type { User } from '@supabase/supabase-js';
import { ILabRepository, LAB_REPOSITORY_TOKEN } from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import type { Lab } from 'src/modules/labs/domain/lab/lab.entity';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { ExternalServiceUnavailableException } from 'src/modules/shared/domain/exceptions/external-service-unavailable.exception';
import { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';
import type { TenantSubscription } from '../../domain/entities/tenant-subscription.entity';
import { daysRemaining } from '../../domain/subscription/days-remaining';
import { BillingCycleEnum } from '../../domain/enums/platform-billing.enums';
import {
  ISubscriptionRepository,
  SUBSCRIPTION_REPOSITORY_TOKEN,
} from '../../domain/subscription/interfaces/subscription-repository.interface';
import { LabIncomeQuery } from '../../infrastructure/database/queries/lab-income.query';
import { LabUsageQuery, type LabUsage } from '../../infrastructure/database/queries/lab-usage.query';
import { AdminTenantListItemDto } from './admin-tenant-list-item.dto';

const NO_USAGE: LabUsage = { samplesThisMonth: 0, samplesTotal: 0, lastSampleAt: null };

/** Every lab with its owner, its plan, what it paid and how much it works with Pathiq. Only reads: a lab without a plan is shown as such. */
@Injectable()
export class AdminGetTenantsHandler {
  constructor(
    @Inject(LAB_REPOSITORY_TOKEN)
    private readonly labRepository: ILabRepository,
    @Inject(SUBSCRIPTION_REPOSITORY_TOKEN)
    private readonly subscriptionRepository: ISubscriptionRepository,
    private readonly supabaseService: SupabaseService,
    private readonly labUsage: LabUsageQuery,
    private readonly labIncome: LabIncomeQuery,
  ) {}

  async execute(): Promise<AdminTenantListItemDto[]> {
    const [labs, subscriptions, accounts, usage, income] = await Promise.all([
      this.labRepository.findAll(),
      this.subscriptionRepository.findAll(),
      this.supabaseService.getClient().auth.admin.listUsers({ perPage: 1000 }),
      this.labUsage.findAll(),
      this.labIncome.findAll(),
    ]);
    // A failed lookup must fail the request, not show every owner with a blank email.
    if (accounts.error) throw new ExternalServiceUnavailableException('Account service');

    const accountById = new Map(accounts.data.users.map((user) => [user.id, user]));
    const subscriptionByLab = new Map(subscriptions.map((subscription) => [subscription.labId, subscription]));

    return labs.map((lab) => ({
      ...toLabFields(lab, accountById),
      ...toPlanFields(subscriptionByLab.get(lab.id) ?? null),
      ...(usage.get(lab.id) ?? NO_USAGE),
      paidTotalInr: income.get(lab.id) ?? 0,
    }));
  }
}

function toLabFields(lab: Lab, accountById: Map<string, User>) {
  const staff = (lab.profiles ?? []).filter((profile) => !profile.removedAt);
  // Only a real owner counts; another staff member is never shown as the owner.
  const owner = staff.find((profile) => profile.role === RoleEnum.OWNER);
  const account = owner && accountById.get(owner.id);
  return {
    labId: lab.id,
    labName: lab.name,
    city: lab.address,
    phone: lab.phoneNumbers?.[0] ?? null,
    createdAt: lab.createdAt,
    ownerName: owner?.fullName ?? null,
    ownerEmail: account?.email ?? null,
    ownerLastSignInAt: account?.last_sign_in_at ?? null,
    staffCount: staff.length,
  };
}

function toPlanFields(subscription: TenantSubscription | null) {
  const plan = subscription?.plan;
  const limits = plan?.featureEntitlements;
  return {
    status: subscription?.status ?? ('NO_PLAN' as const),
    planSlug: plan?.slug ?? null,
    planName: plan?.name ?? null,
    billingCycle: subscription?.billingCycle ?? null,
    priceInr: plan ? (subscription.billingCycle === BillingCycleEnum.YEARLY ? plan.yearlyPriceInr : plan.monthlyPriceInr) : null,
    trialEnd: subscription?.trialEnd ?? null,
    currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
    gracePeriodEnd: subscription?.gracePeriodEnd ?? null,
    daysRemaining: daysRemaining(subscription),
    maxSamplesPerMonth: limits?.max_samples_per_month ?? null,
    maxStaff: limits?.max_staff_members ?? null,
  };
}
