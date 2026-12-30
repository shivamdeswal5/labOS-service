import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import type { IProfileRepository } from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import type { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { UpdateMemberCommand } from './update-member.command';
import type { UpdateMemberDto } from './update-member.dto';
import { UpdateMemberHandler } from './update-member.handler';

describe('UpdateMemberHandler', () => {
  const repository = { findById: vi.fn(), save: vi.fn((profile: Profile) => Promise.resolve(profile)) };
  const staffAccounts = { setSignInAllowed: vi.fn() };
  const handler = new UpdateMemberHandler(
    repository as unknown as IProfileRepository,
    staffAccounts as unknown as StaffAccountService,
  );
  const change = (dto: UpdateMemberDto, labId = 'lab') => handler.execute(new UpdateMemberCommand('member', labId, dto));
  const memberWith = (changes: Partial<Profile>) =>
    repository.findById.mockResolvedValue(
      Object.assign(new Profile(), { id: 'member', labId: 'lab', fullName: 'Asha', role: RoleEnum.PATHOLOGIST, qualification: 'MD', councilRegistrationNumber: null, removedAt: null }, changes),
    );

  beforeEach(() => {
    vi.clearAllMocks();
    memberWith({});
  });

  it('saves the trimmed number and leaves the rest alone', async () => {
    await expect(change({ councilRegistrationNumber: ' DMC/1 ' })).resolves.toMatchObject({
      qualification: 'MD',
      councilRegistrationNumber: 'DMC/1',
      role: RoleEnum.PATHOLOGIST,
      removedAt: null,
    });
    expect(staffAccounts.setSignInAllowed).not.toHaveBeenCalled();
  });

  it('removes someone: they can no longer sign reports or sign in, and their record stays', async () => {
    memberWith({ councilRegistrationNumber: 'DMC/1' });
    const removed = await change({ hasAccess: false });

    expect(removed.removedAt).toBeInstanceOf(Date);
    expect(removed.canSignReports()).toBe(false);
    expect(staffAccounts.setSignInAllowed).toHaveBeenCalledWith('member', false);
  });

  it('lets someone back in', async () => {
    memberWith({ removedAt: new Date() });
    await expect(change({ hasAccess: true })).resolves.toMatchObject({ removedAt: null });
    expect(staffAccounts.setSignInAllowed).toHaveBeenCalledWith('member', true);
  });

  it.each([{ hasAccess: false }, { role: RoleEnum.TECHNICIAN as const }])('never does this to the owner: %o', async (dto) => {
    memberWith({ role: RoleEnum.OWNER });
    await expect(change(dto)).rejects.toBeInstanceOf(DomainValidationException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('treats a member of another lab as not found', async () => {
    await expect(change({ hasAccess: false }, 'other-lab')).rejects.toBeInstanceOf(EntityNotFoundException);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
