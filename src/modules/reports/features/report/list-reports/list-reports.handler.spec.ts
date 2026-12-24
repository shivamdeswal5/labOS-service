import type { IInvoiceRepository } from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import type { IDoctorRepository } from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import type { IReportRepository } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { ListReportsHandler } from './list-reports.handler';
import { ListReportsQuery } from './list-reports.query';

describe('ListReportsHandler', () => {
  const reports = [
    { id: 'report-1', refByDoctorId: 'doctor-1' },
    { id: 'report-2', refByDoctorId: null },
  ];
  const handler = new ListReportsHandler(
    {
      findByLabId: vi.fn().mockResolvedValue(reports),
      countExpectedResults: vi.fn().mockResolvedValue(new Map([['report-1', 16]])),
    } as unknown as IReportRepository,
    {
      findByLabId: vi.fn().mockResolvedValue([
        { id: 'invoice-1', reportId: 'report-1' },
        { id: 'invoice-without-report', reportId: null },
      ]),
    } as unknown as IInvoiceRepository,
    { findByLabId: vi.fn().mockResolvedValue([{ id: 'doctor-1', name: 'Dr Rao' }]) } as unknown as IDoctorRepository,
  );

  it('adds the bill, the doctor and the number of results needed to each report', async () => {
    const [first, second] = await handler.execute(new ListReportsQuery('lab-1'));

    expect(first).toMatchObject({ invoice: { id: 'invoice-1' }, refByDoctor: { name: 'Dr Rao' }, expectedResultCount: 16 });
    expect(second).toMatchObject({ invoice: null, refByDoctor: null, expectedResultCount: 0 });
  });
});
