import { Inject, Injectable } from '@nestjs/common';
import { AddMemberCommand } from './add-member.command';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import {
  IProfileRepository,
  PROFILE_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { StaffEmailAlreadyRegisteredException } from 'src/modules/labs/domain/profile/exceptions/staff-email-already-registered.exception';

export interface AddMemberResult {
  member: Profile;
  /** Single-use link the owner shares with the new member; it signs them in and asks them to choose a password. */
  inviteLink: string;
}

/** Creates a sign-in account for a new staff member and their profile in the owner's lab. */
@Injectable()
export class AddMemberHandler {
  constructor(
    @Inject(PROFILE_REPOSITORY_TOKEN)
    private readonly profileRepository: IProfileRepository,
    private readonly staffAccounts: StaffAccountService,
  ) {}

  async execute(command: AddMemberCommand): Promise<AddMemberResult> {
    const { labId, dto } = command;
    const account = await this.staffAccounts.createInvitedAccount(dto.email.trim().toLowerCase());

    // A pending invitee's account comes back again: never overwrite their profile (it may belong to another lab).
    const existingProfile = await this.profileRepository.findById(account.userId);
    if (existingProfile) {
      throw new StaffEmailAlreadyRegisteredException(existingProfile.labId === labId);
    }

    try {
      const member = await this.profileRepository.save(
        this.profileRepository.create({
          id: account.userId,
          labId,
          fullName: dto.fullName.trim(),
          role: dto.role,
          qualification: dto.qualification?.trim() || null,
          councilRegistrationNumber: dto.councilRegistrationNumber?.trim() || null,
        }),
      );
      return { member, inviteLink: account.inviteLink };
    } catch (error) {
      if (!account.hasEverSignedIn) {
        await this.staffAccounts.deleteAccount(account.userId);
      }
      throw error;
    }
  }
}
