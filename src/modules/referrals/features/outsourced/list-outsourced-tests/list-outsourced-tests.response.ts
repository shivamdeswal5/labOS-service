import type { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';

export function toOutsourcedTestListItem({ report, ...test }: OutsourcedTest) {
  const patient = report.printedPatient();
  return {
    ...test,
    reportNumber: report.reportNumber,
    patientName: patient.name,
    patientAge: patient.age?.label ?? null,
    patientSex: patient.sex,
  };
}

export type OutsourcedTestListItem = ReturnType<typeof toOutsourcedTestListItem>;
