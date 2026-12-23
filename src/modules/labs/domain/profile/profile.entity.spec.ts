import { RoleEnum } from './enums/role.enum';
import { Profile } from './profile.entity';

function aProfile(role: RoleEnum, councilRegistrationNumber: string | null): Profile {
  return Object.assign(new Profile(), { role, councilRegistrationNumber });
}

describe('Profile.canSignReports', () => {
  it.each([RoleEnum.PATHOLOGIST, RoleEnum.OWNER])('allows a %s with a council registration number', (role) => {
    expect(aProfile(role, 'DMC/R/12345').canSignReports()).toBe(true);
  });

  it.each([RoleEnum.PATHOLOGIST, RoleEnum.OWNER])('refuses a %s without a registration number', (role) => {
    expect(aProfile(role, null).canSignReports()).toBe(false);
    expect(aProfile(role, '   ').canSignReports()).toBe(false);
  });

  it.each([RoleEnum.TECHNICIAN, RoleEnum.PHLEBOTOMIST])('never allows a %s, even with a registration number', (role) => {
    expect(aProfile(role, 'DMC/R/12345').canSignReports()).toBe(false);
  });
});
