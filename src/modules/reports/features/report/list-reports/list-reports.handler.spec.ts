import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import type { IInvoiceRepository } from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { PaymentStatusEnum } from 'src/modules/billing/domain/invoice/enums/payment-status.enum';
import type { IDoctorRepository } from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import type { IReportRepository, WorkListEntry } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { ListReportsHandler } from './list-reports.handler';
import { ListReportsQuery } from './list-reports.query';

describe('ListReportsHandler', () => {
  const entry = (changes: object): WorkListEntry => ({
    report: Object.assign(new Report(), {
      patientId: 'patient-1',
      patient: { name: 'Asha New Name', patientNumber: 'P-1', phone: '9999900011', dateOfBirth: null },
      createdAt: new Date('2026-12-24T04:00:00Z'),
      refByDoctorId: null,
      reportPanels: [{ panel: { name: 'CBC', specimens: ['EDTA'] } }],
      values: [{ value: '7.1' }],
      ...changes,
    }),
    dueAt: null,
    enteredResultCount: 1,
    expectedResultCount: 16,
    hasAbnormalResult: false,
  });
  const findByReportIds = vi.fn().mockResolvedValue([
    Object.assign(new Invoice(), { reportId: 'report-1', totalAmount: '500.00', paidAmount: '150.00', paymentStatus: PaymentStatusEnum.PARTIALLY_PAID }),
  ]);
  const findByIds = vi.fn().mockResolvedValue([{ id: 'doctor-1', name: 'Dr Rao' }]);
  const countByStatus = vi.fn().mockResolvedValue({ DRAFT: 30, FINALIZED: 10 });
  const handler = new ListReportsHandler(
    {
      findWorkList: vi.fn().mockResolvedValue({
        data: [
          entry({ id: 'report-1', refByDoctorId: 'doctor-1' }),
          entry({ id: 'report-2', signedPatient: { name: 'Asha Old Name' }, signedPanels: [{ name: 'CBC as signed', specimens: [] }] }),
        ],
        total: 40,
      }),
      countByStatus,
      findDoctorsToPhone: vi.fn().mockResolvedValue([
        Object.assign(new Report(), {
          id: 'report-9', refByDoctorId: 'doctor-1', signedPatient: { name: 'Imran' }, patient: { phone: '+919999900004' },
          criticalResults: [{ parameterName: 'Potassium', value: '6.9', unit: 'mmol/L' }],
        }),
      ]),
      summarizeWork: vi.fn().mockResolvedValue({ toFinish: 30, late: 2, readyToSign: 1, signedToday: 4 }),
    } as unknown as IReportRepository,
    { findByReportIds } as unknown as IInvoiceRepository,
    { findByIds } as unknown as IDoctorRepository,
  );

  it('sends one page with what is owed, the doctor and the counts, and no results', async () => {
    const answer = await handler.execute(new ListReportsQuery('lab-1', { page: 1, limit: 2 }));

    expect(answer).toMatchObject({ total: 40, countByStatus: { DRAFT: 30 }, summary: { late: 2 } });
    expect(answer.data[0]).toMatchObject({ amountDue: 350, doctorName: 'Dr Rao', tests: [{ name: 'CBC', specimens: ['EDTA'] }], expectedResultCount: 16 });
    expect(answer.doctorsToPhone).toEqual([
      { reportId: 'report-9', patientName: 'Imran', patientPhone: '+919999900004', doctorId: 'doctor-1', doctorName: 'Dr Rao', doctorPhone: null, results: [{ parameterName: 'Potassium', value: '6.9', unit: 'mmol/L' }] },
    ]);
    expect(answer.data[0]).not.toHaveProperty('values');
    // Only for the reports of this page.
    expect(findByReportIds).toHaveBeenCalledWith(['report-1', 'report-2'], 'lab-1');
    expect(findByIds).toHaveBeenCalledWith(['doctor-1', 'doctor-1'], 'lab-1');
  });

  it('shows a signed report with the name and tests it was signed with', async () => {
    const { data } = await handler.execute(new ListReportsQuery('lab-1', { page: 1, limit: 2 }));
    expect(data[1]).toMatchObject({ patient: { name: 'Asha Old Name' }, tests: [{ name: 'CBC as signed' }], amountDue: null, doctorName: null });
  });

  it('counts every tab for the same search, whatever tab is open', async () => {
    await handler.execute(new ListReportsQuery('lab-1', { page: 1, limit: 2, status: ReportStatusEnum.DRAFT, search: 'asha' }));
    expect(countByStatus).toHaveBeenLastCalledWith('lab-1', { search: 'asha', isAbnormalOnly: undefined });
  });
});
