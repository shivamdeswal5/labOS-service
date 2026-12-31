import { Inject, Injectable } from '@nestjs/common';
import { ILabRepository, LAB_REPOSITORY_TOKEN } from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { AdminCreateOwnerLinkCommand } from './admin-create-owner-link.command';

/** A new single-use link for a lab owner whose first link expired, so they can choose a password. */
@Injectable()
export class AdminCreateOwnerLinkHandler {
  constructor(
    @Inject(LAB_REPOSITORY_TOKEN)
    private readonly labRepository: ILabRepository,
    private readonly staffAccounts: StaffAccountService,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN)
    private readonly adminActions: IAdminActionRepository,
  ) {}

  async execute({ labId, adminEmail }: AdminCreateOwnerLinkCommand): Promise<{ inviteLink: string }> {
    const lab = await this.labRepository.findById(labId);
    const owner = lab?.profiles?.find((profile) => profile.role === RoleEnum.OWNER);
    if (!owner) throw new EntityNotFoundException('Lab owner', labId);

    const inviteLink = await this.staffAccounts.createSignInLink(owner.id);
    await this.adminActions.record({ action: AdminActionEnum.OWNER_LINK_CREATED, labId, adminEmail });
    return { inviteLink };
  }
}
