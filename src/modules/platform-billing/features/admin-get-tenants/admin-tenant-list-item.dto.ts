export class AdminTenantListItemDto {
  labId: string;
  labName: string;
  city: string;
  phone: string;
  ownerName: string | null;
  ownerEmail: string | null;
  planSlug: string;
  planName: string;
  status: string;
  billingCycle: string;
  trialStart: string;
  trialEnd: string;
  currentPeriodEnd: string | null;
  daysRemaining: number;
  createdAt: string;
}
