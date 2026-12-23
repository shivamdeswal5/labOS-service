import type { Lab } from 'src/modules/labs/domain/lab/lab.entity';
import type { ReferringDoctor } from 'src/modules/referrals/domain/doctor/referring-doctor.entity';
import type { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import type { Report } from 'src/modules/reports/domain/report/report.entity';

/**
 * What anyone holding a report link can see: only what is printed on the report.
 * Every field is listed by hand, so a new column never becomes public by accident. Never add the patient's phone,
 * address or date of birth, prices, or lab, patient and staff ids.
 */
export function toSharedReportResponse(report: Report, lab: Lab, referringDoctor: ReferringDoctor | null, outsourcedTests: OutsourcedTest[]) {
  const { signer } = report;
  const patient = report.printedPatient();

  return {
    id: report.id,
    reportNumber: report.reportNumber,
    status: report.status,
    remarks: report.remarks,
    shareToken: report.shareToken,
    sampleCollectedAt: report.sampleCollectedAt,
    finalizedAt: report.finalizedAt,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
    lab: {
      name: lab.name,
      address: lab.address,
      phoneNumbers: lab.phoneNumbers,
      accentColor: lab.accentColor,
      tagline: lab.tagline,
      footerNote: lab.footerNote,
      printSettings: lab.printSettings,
    },
    patient: {
      name: patient.name,
      patientNumber: patient.patientNumber,
      // Only the words: with an exact number of days anyone could work out the date of birth.
      age: patient.age?.label ?? null,
      sex: patient.sex,
    },
    refByDoctor: referringDoctor ? { name: referringDoctor.name } : null,
    signer: signer
      ? {
          fullName: signer.fullName,
          qualification: signer.qualification,
          councilRegistrationNumber: signer.councilRegistrationNumber,
          signatureUrl: signer.signatureUrl,
        }
      : null,
    reportPanels: report.printedPanels().map((panel) => ({ panelId: panel.id, panel })),
    outsourcedTests: outsourcedTests.map(toPrintedOutsourcedTest),
    values: report.values.map(({ parameterId, value, isOutOfRange, remarks }) => ({
      parameterId,
      value,
      isOutOfRange,
      remarks,
    })),
  };
}

/** What a patient may see of a send-out: never its cost, courier or internal notes. */
const toPrintedOutsourcedTest = (test: OutsourcedTest) => ({
  id: test.id,
  testName: test.testName,
  referenceLabName: test.referenceLabName,
  resultSummary: test.resultSummary,
  receivedAt: test.receivedAt,
});

export type SharedReportResponse = ReturnType<typeof toSharedReportResponse>;
