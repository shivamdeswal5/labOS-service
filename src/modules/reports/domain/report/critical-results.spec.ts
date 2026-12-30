import type { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { Report } from './report.entity';

const potassium = (value: string) => ({ parameterName: 'Potassium', value, unit: 'mmol/L' });
const caller = { id: 'profile-1', fullName: 'Ravi' } as Profile;
const NOW = new Date('2026-12-24T06:00:00Z');

describe('Telling the doctor about a critical result', () => {
  it('announces only what was not announced before', () => {
    const report = new Report();
    expect(report.recordCriticalResults([potassium('7.1')])).toHaveLength(1);
    expect(report.recordCriticalResults([potassium('7.1')])).toHaveLength(0);
    expect(report.recordCriticalResults([potassium('7.4')])).toHaveLength(1);
  });

  it('stays told while the results stay the same, and the first call counts', () => {
    const report = new Report();
    report.recordCriticalResults([potassium('7.1')]);
    report.recordDoctorTold(caller, NOW);
    report.recordCriticalResults([potassium('7.1')]);
    expect(report.recordDoctorTold({ id: 'profile-2', fullName: 'Asha' } as Profile, new Date())).toEqual({ criticalToldAt: NOW, criticalToldByName: 'Ravi' });
  });

  it('must be told again after another critical result', () => {
    const report = new Report();
    report.recordCriticalResults([potassium('7.1')]);
    report.recordDoctorTold(caller, NOW);
    report.recordCriticalResults([potassium('7.1'), { parameterName: 'Sodium', value: '110', unit: 'mmol/L' }]);
    expect(report).toMatchObject({ criticalToldAt: null, criticalToldBy: null, criticalCaller: null });
  });

  it('refuses when nothing is critical, for example after a typing mistake was corrected', () => {
    const report = new Report();
    report.recordCriticalResults([potassium('71')]);
    report.recordCriticalResults([]);
    expect(report.criticalResults).toBeNull();
    expect(() => report.recordDoctorTold(caller, NOW)).toThrow('no critical result');
  });
});
