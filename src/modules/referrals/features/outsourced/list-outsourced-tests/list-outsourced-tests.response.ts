import type { OutsourcedTestTotals } from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import type { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import type { Page } from 'src/modules/shared/domain/common/page';

export function toOutsourcedTestListItem({ report, receiver, ...test }: OutsourcedTest) {
  const patient = report.printedPatient();
  return {
    ...test,
    receivedByName: receiver?.fullName ?? null,
    reportNumber: report.reportNumber,
    patientName: patient.name,
    patientAge: patient.age?.label ?? null,
    patientSex: patient.sex,
  };
}

export type OutsourcedTestListItem = ReturnType<typeof toOutsourcedTestListItem>;

export interface ListOutsourcedTestsResponse extends Page<OutsourcedTestListItem>, OutsourcedTestTotals {}
