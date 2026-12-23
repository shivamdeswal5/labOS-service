import { Patient } from './patient.entity';

const NOW = new Date('2026-12-23T06:00:00Z');
const aPatient = () => Object.assign(new Patient(), { dateOfBirth: '1990-05-01', isBirthDateEstimated: false });

describe('Patient.recordAge', () => {
  it('marks a date of birth worked out from an age as estimated', () => {
    const patient = aPatient();
    patient.recordAge({ age: '5 MOS' }, NOW);
    expect(patient).toMatchObject({ dateOfBirth: '2026-07-23', isBirthDateEstimated: true });
  });

  it('prefers the exact date of birth', () => {
    const patient = aPatient();
    patient.recordAge({ age: '5 MOS', dateOfBirth: '2026-07-30' }, NOW);
    expect(patient).toMatchObject({ dateOfBirth: '2026-07-30', isBirthDateEstimated: false });
  });

  it('changes nothing when neither was sent, and clears it when asked', () => {
    const patient = aPatient();
    patient.recordAge({}, NOW);
    expect(patient.dateOfBirth).toBe('1990-05-01');
    patient.recordAge({ dateOfBirth: null }, NOW);
    expect(patient.dateOfBirth).toBeNull();
  });

  it('uses the day at the lab, not the server', () => {
    const patient = aPatient();
    patient.recordAge({ age: '0 DAYS' }, new Date('2026-12-22T20:00:00Z'));
    expect(patient.dateOfBirth).toBe('2026-12-23');
  });
});
