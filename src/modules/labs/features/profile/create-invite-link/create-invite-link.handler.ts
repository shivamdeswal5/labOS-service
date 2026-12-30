import { Inject, Injectable } from '@nestjs/common';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import {
  IProfileRepository,
  PROFILE_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { CreateInviteLinkCommand } from './create-invite-link.command';

/** Issues a new single-use sign-in link for a staff member whose invite expired or who forgot their password. */
@Injectable()
export class CreateInviteLinkHandler {
  constructor(
    @Inject(PROFILE_REPOSITORY_TOKEN)
    private readonly profileRepository: IProfileRepository,
    private readonly staffAccounts: StaffAccountService,
  ) {}

  async execute(command: CreateInviteLinkCommand): Promise<{ inviteLink: string }> {
    const member = await this.profileRepository.findById(command.memberId);
    if (!member || member.labId !== command.labId) {
      throw new EntityNotFoundException('Staff member', command.memberId);
    }
    if (member.removedAt) {
      throw new DomainValidationException('This person was removed from the lab. Let them back in first.');
    }
    if (member.role === RoleEnum.OWNER) {
      throw new DomainValidationException('The lab owner signs in with their own password; use "Forgot password" instead.');
    }

    return { inviteLink: await this.staffAccounts.createSignInLink(member.id) };
  }
}
