import { Inject, Injectable } from '@nestjs/common';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import {
  IProfileRepository,
  PROFILE_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { UpdateMemberCommand } from './update-member.command';

/** The owner changes a colleague's details or job, or removes them. A signature is set only by its own signer. */
@Injectable()
export class UpdateMemberHandler {
  constructor(
    @Inject(PROFILE_REPOSITORY_TOKEN)
    private readonly profileRepository: IProfileRepository,
    private readonly staffAccounts: StaffAccountService,
  ) {}

  async execute({ memberId, labId, dto }: UpdateMemberCommand): Promise<Profile> {
    const member = await this.profileRepository.findById(memberId);
    if (!member || member.labId !== labId) {
      throw new EntityNotFoundException('Staff member', memberId);
    }
    if (member.role === RoleEnum.OWNER && (dto.role !== undefined || dto.hasAccess !== undefined)) {
      throw new DomainValidationException('The owner stays the owner, and cannot be removed from the lab.');
    }

    if (dto.fullName !== undefined) member.fullName = dto.fullName.trim();
    if (dto.role !== undefined) member.role = dto.role;
    if (dto.qualification !== undefined) member.qualification = dto.qualification?.trim() || null;
    if (dto.councilRegistrationNumber !== undefined) {
      member.councilRegistrationNumber = dto.councilRegistrationNumber?.trim() || null;
    }
    if (dto.hasAccess !== undefined) {
      // Kept, not deleted: their name stays on the reports they signed and the payments they took.
      member.removedAt = dto.hasAccess ? null : (member.removedAt ?? new Date());
    }

    // Saved first: from here on the API refuses them, whatever happens to the sign-in account.
    const saved = await this.profileRepository.save(member);
    if (dto.hasAccess !== undefined) await this.staffAccounts.setSignInAllowed(member.id, dto.hasAccess);
    return saved;
  }
}
