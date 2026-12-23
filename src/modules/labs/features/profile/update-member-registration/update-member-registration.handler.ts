import { Inject, Injectable } from '@nestjs/common';
import {
  IProfileRepository,
  PROFILE_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { UpdateMemberRegistrationCommand } from './update-member-registration.command';

/** The owner corrects a colleague's qualification or registration number. A signature is set only by its own signer. */
@Injectable()
export class UpdateMemberRegistrationHandler {
  constructor(
    @Inject(PROFILE_REPOSITORY_TOKEN)
    private readonly profileRepository: IProfileRepository,
  ) {}

  async execute({ memberId, labId, dto }: UpdateMemberRegistrationCommand): Promise<Profile> {
    const member = await this.profileRepository.findById(memberId);
    if (!member || member.labId !== labId) {
      throw new EntityNotFoundException('Staff member', memberId);
    }

    if (dto.qualification !== undefined) member.qualification = dto.qualification?.trim() || null;
    if (dto.councilRegistrationNumber !== undefined) {
      member.councilRegistrationNumber = dto.councilRegistrationNumber?.trim() || null;
    }

    return this.profileRepository.save(member);
  }
}
