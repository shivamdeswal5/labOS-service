import { Inject, Injectable } from '@nestjs/common';
import { AdminUpdatePlanCommand } from './admin-update-plan.command';
import { PlatformPlan } from '../../domain/entities/platform-plan.entity';
import {
  IPlanRepository,
  PLAN_REPOSITORY_TOKEN,
} from '../../domain/plan/interfaces/plan-repository.interface';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { PlanNotFoundException } from '../../domain/exceptions/platform-billing.exceptions';

@Injectable()
export class AdminUpdatePlanHandler {
  constructor(
    @Inject(PLAN_REPOSITORY_TOKEN)
    private readonly planRepo: IPlanRepository,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN)
    private readonly adminActions: IAdminActionRepository,
  ) {}

  async execute(command: AdminUpdatePlanCommand): Promise<PlatformPlan> {
    const { planId, dto, adminEmail } = command;
    const plan = await this.planRepo.findById(planId);

    if (!plan) {
      throw new PlanNotFoundException(planId);
    }

    if (dto.name !== undefined) plan.name = dto.name;
    if (dto.description !== undefined) plan.description = dto.description;
    if (dto.monthlyPriceInr !== undefined) plan.monthlyPriceInr = dto.monthlyPriceInr;
    if (dto.yearlyPriceInr !== undefined) plan.yearlyPriceInr = dto.yearlyPriceInr;
    if (dto.featureEntitlements !== undefined) plan.featureEntitlements = dto.featureEntitlements;
    if (dto.isActive !== undefined) plan.isActive = dto.isActive;
    if (dto.isPublic !== undefined) plan.isPublic = dto.isPublic;

    const saved = await this.planRepo.save(plan);

    await this.adminActions.record({
      action: AdminActionEnum.PLAN_CHANGED,
      labId: null,
      adminEmail,
      detail: `${plan.name}: ₹${plan.monthlyPriceInr} a month, ₹${plan.yearlyPriceInr} a year`,
    });

    return saved;
  }
}
