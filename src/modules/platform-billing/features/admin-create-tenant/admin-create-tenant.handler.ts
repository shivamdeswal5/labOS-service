import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ILabRepository, LAB_REPOSITORY_TOKEN } from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import {
  IProfileRepository,
  PROFILE_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';
import { ExternalServiceUnavailableException } from 'src/modules/shared/domain/exceptions/external-service-unavailable.exception';
import { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';
import { SubscriptionStatusEnum } from '../../domain/enums/platform-billing.enums';
import { DuplicateUtrException, PlanNotFoundException } from '../../domain/exceptions/platform-billing.exceptions';
import { IPaymentRepository, PAYMENT_REPOSITORY_TOKEN } from '../../domain/payment/interfaces/payment-repository.interface';
import { IPlanRepository, PLAN_REPOSITORY_TOKEN } from '../../domain/plan/interfaces/plan-repository.interface';
import {
  ISubscriptionRepository,
  SUBSCRIPTION_REPOSITORY_TOKEN,
} from '../../domain/subscription/interfaces/subscription-repository.interface';
import { AdminManualActivationCommand } from '../admin-manual-activation/admin-manual-activation.command';
import { AdminManualActivationHandler } from '../admin-manual-activation/admin-manual-activation.handler';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { newTrial } from '../../domain/subscription/new-trial';
import { AdminCreateTenantCommand } from './admin-create-tenant.command';
import { AdminOnboardPaymentStatusEnum } from './admin-create-tenant.dto';

export interface AdminCreateTenantResult {
  success: boolean;
  labId: string;
  labName: string;
  ownerEmail: string;
  /** Single-use link with which the owner chooses their own password. No password is ever sent or shown. */
  inviteLink: string;
  planSlug: string;
  status: string;
  invoiceNumber?: string;
}

interface OwnerAccount {
  userId: string;
  inviteLink: string;
  isNew: boolean;
}

/** Sets up a lab for its owner: their account, the lab, and a trial or a plan already paid by bank transfer. */
@Injectable()
export class AdminCreateTenantHandler {
  constructor(
    @Inject(LAB_REPOSITORY_TOKEN)
    private readonly labRepository: ILabRepository,
    @Inject(PROFILE_REPOSITORY_TOKEN)
    private readonly profileRepository: IProfileRepository,
    @Inject(SUBSCRIPTION_REPOSITORY_TOKEN)
    private readonly subscriptionRepo: ISubscriptionRepository,
    @Inject(PLAN_REPOSITORY_TOKEN)
    private readonly planRepo: IPlanRepository,
    @Inject(PAYMENT_REPOSITORY_TOKEN)
    private readonly paymentRepo: IPaymentRepository,
    private readonly supabaseService: SupabaseService,
    private readonly staffAccounts: StaffAccountService,
    private readonly manualActivationHandler: AdminManualActivationHandler,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN)
    private readonly adminActions: IAdminActionRepository,
  ) {}

  async execute(command: AdminCreateTenantCommand): Promise<AdminCreateTenantResult> {
    const { dto, adminEmail } = command;
    const ownerEmail = dto.ownerEmail.trim().toLowerCase();
    const isPaid = dto.paymentStatus === AdminOnboardPaymentStatusEnum.PAID;
    const utrNumber = dto.utrNumber?.trim() ?? '';

    // Everything that can be refused is checked first, so a refusal never leaves a half-made lab behind.
    const plan = await this.planRepo.findBySlug(dto.planSlug);
    if (!plan) throw new PlanNotFoundException(dto.planSlug);
    if (isPaid && !utrNumber) {
      throw new BadRequestException('The bank reference (UTR) is required when the lab has already paid');
    }
    if (isPaid && (await this.paymentRepo.findByPaymentId(utrNumber))) throw new DuplicateUtrException(utrNumber);

    const owner = await this.findOrInviteOwner(ownerEmail);
    const lab = await this.createLab(command, owner);

    let invoiceNumber: string | undefined;
    if (isPaid) {
      const activation = await this.manualActivationHandler.execute(
        new AdminManualActivationCommand(
          {
            labId: lab.id,
            planSlug: dto.planSlug,
            billingCycle: dto.billingCycle,
            utrNumber,
            notes: dto.notes || `Set up by ${adminEmail}`,
          },
          adminEmail,
        ),
      );
      invoiceNumber = activation.invoiceNumber;
    } else {
      const trial = newTrial({ labId: lab.id, planId: plan.id, billingCycle: dto.billingCycle });
      await this.subscriptionRepo.save(this.subscriptionRepo.create(trial));
    }

    const status = isPaid ? SubscriptionStatusEnum.ACTIVE : SubscriptionStatusEnum.TRIALING;
    await this.adminActions.record({
      action: AdminActionEnum.LAB_ADDED,
      labId: lab.id,
      adminEmail,
      detail: isPaid ? `${plan.name}, already paid` : `${plan.name}, free trial`,
    });

    return {
      success: true,
      labId: lab.id,
      labName: lab.name,
      ownerEmail,
      inviteLink: owner.inviteLink,
      planSlug: plan.slug,
      status,
      invoiceNumber,
    };
  }

  /** Someone who signed up but never finished setup keeps their account. A person belongs to one lab only. */
  private async findOrInviteOwner(email: string): Promise<OwnerAccount> {
    const { data, error } = await this.supabaseService.getClient().auth.admin.listUsers({ perPage: 1000 });
    if (error) throw new ExternalServiceUnavailableException('Account service');

    const existing = data.users.find((user) => user.email?.toLowerCase() === email);
    if (existing) {
      if (await this.profileRepository.findById(existing.id)) {
        throw new EntityConflictException('This email already belongs to a lab. Use a different email for the owner.');
      }
      return { userId: existing.id, inviteLink: await this.staffAccounts.createSignInLink(existing.id), isNew: false };
    }

    const { userId, inviteLink } = await this.staffAccounts.createInvitedAccount(email);
    return { userId, inviteLink, isNew: true };
  }

  private async createLab({ dto }: AdminCreateTenantCommand, owner: OwnerAccount) {
    try {
      return await this.labRepository.createLabWithOwner(
        {
          name: dto.labName.trim(),
          address: dto.city.trim(),
          phoneNumbers: [dto.phoneNumber.trim()],
          accentColor: '#0f766e',
          tagline: null,
          footerNote: 'NOT VALID FOR MEDICO LEGAL PURPOSE',
        },
        { id: owner.userId, fullName: dto.ownerFullName.trim(), role: RoleEnum.OWNER },
      );
    } catch (error) {
      if (owner.isNew) await this.staffAccounts.deleteAccount(owner.userId);
      throw error;
    }
  }
}
