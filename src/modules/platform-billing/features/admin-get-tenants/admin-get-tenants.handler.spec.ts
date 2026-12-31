import { describe, expect, it, vi } from 'vitest';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { BillingCycleEnum, SubscriptionStatusEnum } from '../../domain/enums/platform-billing.enums';
import { AdminGetTenantsHandler } from './admin-get-tenants.handler';

const PLAN = { slug: 'GROWTH', name: 'Growth', monthlyPriceInr: 999, yearlyPriceInr: 9990, featureEntitlements: {} };

function listWith(subscriptions: object[], accounts: object = { data: { users: [] }, error: null }) {
  const labs = ['lab-1', 'lab-2'].map((id) => ({ id, name: id, address: '', profiles: [{ id: `owner-${id}`, role: RoleEnum.OWNER, fullName: 'Asha' }] }));
  return new AdminGetTenantsHandler(
    { findAll: vi.fn().mockResolvedValue(labs) } as any,
    { findAll: vi.fn().mockResolvedValue(subscriptions) } as any,
    { getClient: () => ({ auth: { admin: { listUsers: vi.fn().mockResolvedValue(accounts) } } }) } as any,
    { findAll: vi.fn().mockResolvedValue(new Map()) } as any,
    { findAll: vi.fn().mockResolvedValue(new Map([['lab-1', 10989]])) } as any,
  ).execute();
}

describe('AdminGetTenantsHandler', () => {
  it.each([
    [BillingCycleEnum.MONTHLY, 999],
    [BillingCycleEnum.YEARLY, 9990],
  ])('gives the price of the plan for a lab that pays %s', async (billingCycle, priceInr) => {
    const [lab] = await listWith([{ labId: 'lab-1', status: SubscriptionStatusEnum.ACTIVE, billingCycle, plan: PLAN, currentPeriodEnd: new Date() }]);
    expect(lab).toMatchObject({ planName: 'Growth', priceInr, paidTotalInr: 10989 });
  });

  it('shows a lab without a plan as such, with nothing paid', async () => {
    const [, lab] = await listWith([]);
    expect(lab).toMatchObject({ status: 'NO_PLAN', priceInr: null, paidTotalInr: 0, samplesTotal: 0 });
  });

  it('fails when the accounts cannot be read, instead of showing owners without an email', async () => {
    await expect(listWith([], { data: { users: [] }, error: new Error('down') })).rejects.toThrow();
  });
});
