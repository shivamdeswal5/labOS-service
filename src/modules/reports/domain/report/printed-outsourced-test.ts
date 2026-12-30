import type { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';

/** A send-out as printed on a report. A patient sees it too, so never its cost, courier or internal notes. */
export const toPrintedOutsourcedTest = (test: OutsourcedTest) => ({
  id: test.id,
  testName: test.testName,
  referenceLabName: test.referenceLabName,
  resultSummary: test.resultSummary,
  receivedAt: test.receivedAt,
});

export type PrintedOutsourcedTest = ReturnType<typeof toPrintedOutsourcedTest>;
