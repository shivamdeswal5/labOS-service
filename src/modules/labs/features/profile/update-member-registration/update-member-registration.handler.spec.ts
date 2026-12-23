import type { IProfileRepository } from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { UpdateMemberRegistrationCommand } from './update-member-registration.command';
import { UpdateMemberRegistrationHandler } from './update-member-registration.handler';

describe('UpdateMemberRegistrationHandler', () => {
  const repository = { findById: vi.fn(), save: vi.fn((profile: Profile) => Promise.resolve(profile)) };
  const handler = new UpdateMemberRegistrationHandler(repository as unknown as IProfileRepository);

  beforeEach(() => {
    vi.clearAllMocks();
    repository.findById.mockResolvedValue(
      Object.assign(new Profile(), { id: 'member', labId: 'lab', qualification: 'MD', councilRegistrationNumber: null }),
    );
  });

  it('saves the trimmed number and leaves the rest alone', async () => {
    const command = new UpdateMemberRegistrationCommand('member', 'lab', { councilRegistrationNumber: ' DMC/1 ' });

    await expect(handler.execute(command)).resolves.toMatchObject({ qualification: 'MD', councilRegistrationNumber: 'DMC/1' });
  });

  it('treats a member of another lab as not found', async () => {
    const command = new UpdateMemberRegistrationCommand('member', 'other-lab', { councilRegistrationNumber: 'X' });

    await expect(handler.execute(command)).rejects.toBeInstanceOf(EntityNotFoundException);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
