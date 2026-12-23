import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import type { IProfileRepository } from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import type { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { CreateInviteLinkCommand } from './create-invite-link.command';
import { CreateInviteLinkHandler } from './create-invite-link.handler';

describe('CreateInviteLinkHandler', () => {
  const profileRepository = { findById: vi.fn() };
  const staffAccounts = { createSignInLink: vi.fn() };
  const handler = new CreateInviteLinkHandler(
    profileRepository as unknown as IProfileRepository,
    staffAccounts as unknown as StaffAccountService,
  );
  const member = (labId: string, role = RoleEnum.TECHNICIAN) => Object.assign(new Profile(), { id: 'member-1', labId, role });

  beforeEach(() => vi.clearAllMocks());

  it('returns a new sign-in link for a member of the same lab', async () => {
    profileRepository.findById.mockResolvedValue(member('lab-1'));
    staffAccounts.createSignInLink.mockResolvedValue('https://app.test/link');

    await expect(handler.execute(new CreateInviteLinkCommand('member-1', 'lab-1'))).resolves.toEqual({
      inviteLink: 'https://app.test/link',
    });
  });

  it('treats a member of another lab as not found', async () => {
    profileRepository.findById.mockResolvedValue(member('other-lab'));

    await expect(handler.execute(new CreateInviteLinkCommand('member-1', 'lab-1'))).rejects.toBeInstanceOf(EntityNotFoundException);
    expect(staffAccounts.createSignInLink).not.toHaveBeenCalled();
  });

  it('refuses to create a sign-in link for the owner', async () => {
    profileRepository.findById.mockResolvedValue(member('lab-1', RoleEnum.OWNER));

    await expect(handler.execute(new CreateInviteLinkCommand('member-1', 'lab-1'))).rejects.toBeInstanceOf(DomainValidationException);
  });
});
