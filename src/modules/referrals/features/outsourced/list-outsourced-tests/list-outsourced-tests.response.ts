import type { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';

export function toOutsourcedTestListItem({ report, ...test }: OutsourcedTest) {
  return {
    ...test,
    reportNumber: report.reportNumber,
    patientName: report.patient.name,
    patientAge: report.patient.age,
    patientSex: report.patient.sex,
  };
}

export type OutsourcedTestListItem = ReturnType<typeof toOutsourcedTestListItem>;
