import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import type { IProfileRepository } from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import type { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { AddMemberCommand } from './add-member.command';
import type { AddMemberDto } from './add-member.dto';
import { AddMemberHandler } from './add-member.handler';

const LAB_ID = 'lab-1';

function aPathologistInvite(): AddMemberDto {
  return {
    email: '  Dr.Sen@Lab.TEST ',
    fullName: ' Dr. Ananya Sen ',
    role: RoleEnum.PATHOLOGIST,
    qualification: 'MD (Pathology)',
    councilRegistrationNumber: ' DMC/R/12345 ',
  };
}

describe('AddMemberHandler', () => {
  const profileRepository = {
    findById: vi.fn(),
    create: vi.fn((data: Partial<Profile>) => Object.assign(new Profile(), data)),
    save: vi.fn(async (profile: Profile) => profile),
  };
  const staffAccounts = { createInvitedAccount: vi.fn(), deleteAccount: vi.fn() };
  const handler = new AddMemberHandler(
    profileRepository as unknown as IProfileRepository,
    staffAccounts as unknown as StaffAccountService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    profileRepository.findById.mockResolvedValue(null);
    staffAccounts.createInvitedAccount.mockResolvedValue({
      userId: 'user-1',
      inviteLink: 'https://app.test/auth/callback?x',
      hasEverSignedIn: false,
    });
  });

  it('creates the account, then the profile in the owner lab, and returns the invite link', async () => {
    const result = await handler.execute(new AddMemberCommand(LAB_ID, aPathologistInvite()));

    expect(staffAccounts.createInvitedAccount).toHaveBeenCalledWith('dr.sen@lab.test');
    expect(result.inviteLink).toBe('https://app.test/auth/callback?x');
    expect(result.member).toMatchObject({
      id: 'user-1',
      labId: LAB_ID,
      fullName: 'Dr. Ananya Sen',
      role: RoleEnum.PATHOLOGIST,
      councilRegistrationNumber: 'DMC/R/12345',
    });
    expect(result.member.canSignReports()).toBe(true);
  });

  it('deletes the new account when saving the profile fails, and rethrows the original error', async () => {
    const saveError = new Error('database down');
    profileRepository.save.mockRejectedValueOnce(saveError);

    await expect(handler.execute(new AddMemberCommand(LAB_ID, aPathologistInvite()))).rejects.toBe(saveError);
    expect(staffAccounts.deleteAccount).toHaveBeenCalledWith('user-1');
  });

  it.each([
    ['in the same lab', LAB_ID, /already in your team/],
    ['in another lab', 'other-lab', /already has a Pathiq account/],
  ])('refuses an email whose account already has a profile %s, without touching it', async (_where, labId, message) => {
    profileRepository.findById.mockResolvedValue(Object.assign(new Profile(), { id: 'user-1', labId }));

    await expect(handler.execute(new AddMemberCommand(LAB_ID, aPathologistInvite()))).rejects.toThrow(message);
    expect(profileRepository.save).not.toHaveBeenCalled();
    expect(staffAccounts.deleteAccount).not.toHaveBeenCalled();
  });

  it('never deletes an account that has been used, even if saving the profile fails', async () => {
    staffAccounts.createInvitedAccount.mockResolvedValue({ userId: 'user-1', inviteLink: 'x', hasEverSignedIn: true });
    profileRepository.save.mockRejectedValueOnce(new Error('database down'));

    await expect(handler.execute(new AddMemberCommand(LAB_ID, aPathologistInvite()))).rejects.toThrow('database down');
    expect(staffAccounts.deleteAccount).not.toHaveBeenCalled();
  });

  it('creates no profile when the account cannot be created', async () => {
    staffAccounts.createInvitedAccount.mockRejectedValue(new Error('conflict'));

    await expect(handler.execute(new AddMemberCommand(LAB_ID, aPathologistInvite()))).rejects.toThrow('conflict');
    expect(profileRepository.save).not.toHaveBeenCalled();
  });
});
