import type { AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';

export const TEST_LAB_ID = '11111111-1111-4111-8111-111111111111';
export const TEST_USER_ID = '22222222-2222-4222-8222-222222222222';

/** The user the AuthGuard would attach to the request after verifying a JWT. */
export function anAuthenticatedUser(overrides: { role?: RoleEnum; labId?: string } = {}): AuthenticatedUser {
  const labId = overrides.labId ?? TEST_LAB_ID;

  const profile = new Profile();
  profile.id = TEST_USER_ID;
  profile.labId = labId;
  profile.fullName = 'Test User';
  profile.role = overrides.role ?? RoleEnum.OWNER;

  return { id: TEST_USER_ID, email: 'test.user@example.com', profile, labId };
}
