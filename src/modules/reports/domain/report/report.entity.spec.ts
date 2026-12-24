import { describe, expect, it } from 'vitest';
import { NormalRangeTypeEnum } from 'src/modules/panels/domain/panel/enums/normal-range-type.enum';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { Report } from './report.entity';

const parameter = {
  id: 'hb',
  name: 'Haemoglobin',
  normalRange: {
    type: NormalRangeTypeEnum.BY_AGE,
    ages: [
      { to: { value: 1, unit: 'years' }, min: 1, max: 2 },
      { from: { value: 18, unit: 'years' }, min: 12, max: 17 },
    ],
  },
};

const reportOf = (dateOfBirth: string): Report =>
  Object.assign(new Report(), {
    id: 'r1',
    sampleCollectedAt: new Date('2026-12-01T06:00:00Z'),
    patient: { name: 'Asha', patientNumber: 'P-1', sex: SexEnum.FEMALE, dateOfBirth },
    reportPanels: [{ panelId: 'cbc', panel: { id: 'cbc', name: 'CBC', tatMinutes: 45, sections: [{ id: 's', name: 'Main', parameters: [parameter] }] } }],
  });

const rangeIn = (report: Report) => report.toJSON().reportPanels[0].panel.sections[0].parameters[0].normalRange;

describe('Report: ranges by age', () => {
  it('sends only the range that fits the patient on the day of the sample', () => {
    expect(rangeIn(reportOf('1980-01-01'))).toMatchObject({ type: 'numeric', min: 12, max: 17 });
    // Turned one after the sample was taken.
    expect(rangeIn(reportOf('2025-12-02'))).toMatchObject({ type: 'numeric', min: 1, max: 2 });
  });

  it('has no limits for a child without a range', () => {
    expect(rangeIn(reportOf('2020-01-01'))).toEqual({ type: 'numeric' });
  });

  it('keeps the signed range when the date of birth is corrected later', () => {
    const report = reportOf('1980-01-01');
    report.signedPanels = report.printedPanels();
    report.signedPatient = report.printedPatient();
    report.patient.dateOfBirth = '2020-01-01';
    expect(rangeIn(report)).toMatchObject({ min: 12, max: 17 });
    expect(report.parameterOf('hb').normalRange).toMatchObject({ min: 12, max: 17 });
  });
});

it('sends how long each test takes, also for a signed report, because the due time is counted from it', () => {
  const report = reportOf('1980-01-01');
  expect(report.toJSON().reportPanels[0].panel).toMatchObject({ tatMinutes: 45 });
  report.signedPanels = report.printedPanels();
  expect(report.toJSON().reportPanels[0].panel).toMatchObject({ tatMinutes: 45 });
});
