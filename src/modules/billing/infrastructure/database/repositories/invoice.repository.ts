import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In, type FindOptionsWhere } from 'typeorm';
import { Invoice, type TakenPayment } from 'src/modules/billing/domain/invoice/invoice.entity';
import { InvoicePayment } from 'src/modules/billing/domain/invoice/invoice-payment.entity';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { Patient } from 'src/modules/reports/domain/patient/patient.entity';
import {
  IInvoiceRepository,
  FindInvoicesFilter,
  FindPaymentsFilter,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import {
  PaymentStatusEnum,
  PaymentStatusEnumMapper,
} from 'src/modules/billing/domain/invoice/enums/payment-status.enum';
import { InvoicePaymentFilterEnum } from 'src/modules/billing/domain/invoice/enums/invoice-payment-filter.enum';
import { PaymentMethodEnumMapper } from 'src/modules/billing/domain/invoice/enums/payment-method.enum';
import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { containing, fetchPage } from 'src/modules/shared/infrastructure/database/queries/list-queries';

const STATUSES_OF_FILTER: Record<InvoicePaymentFilterEnum, PaymentStatusEnum[]> = {
  [InvoicePaymentFilterEnum.PAID]: [PaymentStatusEnum.PAID],
  [InvoicePaymentFilterEnum.DUE]: [PaymentStatusEnum.UNPAID, PaymentStatusEnum.PARTIALLY_PAID],
};
const MATCHES_SEARCH = `(invoice.invoice_number ILIKE :search
  OR EXISTS (SELECT 1 FROM reports r WHERE r.id = invoice.report_id AND r.report_number ILIKE :search)
  OR EXISTS (SELECT 1 FROM invoice_items i WHERE i.invoice_id = invoice.id AND i.description ILIKE :search)
  OR EXISTS (SELECT 1 FROM patients p WHERE p.id = invoice.patient_id
             AND (p.name ILIKE :search OR p.phone ILIKE :search OR p.patient_number ILIKE :search)))`;

@Injectable()
export class InvoiceRepository implements IInvoiceRepository {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepo: Repository<Invoice>,
    private readonly dataSource: DataSource,
  ) { }

  private async addDetails(invoices: Invoice[]): Promise<Invoice[]> {
    if (invoices.length === 0) return invoices;

    const patientIds = [
      ...new Set(invoices.map((inv) => inv.patientId).filter(Boolean)),
    ];
    if (patientIds.length === 0) return invoices;

    // Deleted patients are included: their old invoices must still show who was billed.
    const patients = await this.dataSource.getRepository(Patient).find({ where: { id: In(patientIds) }, withDeleted: true });
    const reports = await this.dataSource.getRepository(Report).find({
      select: { id: true, reportNumber: true, status: true },
      where: { id: In(invoices.flatMap(({ reportId }) => reportId ?? [])) },
    });
    const patientMap = new Map(patients.map((patient) => [patient.id, patient]));

    for (const invoice of invoices) {
      const report = reports.find(({ id }) => id === invoice.reportId);
      const patient = patientMap.get(invoice.patientId) ?? null;
      Object.assign(invoice, {
        patient,
        patientName: patient?.name ?? null,
        patientMrn: patient?.patientNumber ?? null,
        patientPhone: patient?.phone ?? null,
        reportNumber: report?.reportNumber ?? null,
        isReportSigned: report?.status === ReportStatusEnum.FINALIZED,
        testsBilled: (invoice.items ?? []).map((item) => item.description).join(', '),
      });
    }

    return invoices;
  }

  async findById(id: string, labId: string): Promise<Invoice | null> {
    return this.findOneWithDetails({ id, labId });
  }

  async findByReportId(reportId: string, labId: string): Promise<Invoice | null> {
    return this.findOneWithDetails({ reportId, labId });
  }

  private async findOneWithDetails(where: FindOptionsWhere<Invoice>): Promise<Invoice | null> {
    const invoice = await this.invoiceRepo.findOne({
      where,
      relations: { items: true, payments: true },
      order: { payments: { paidAt: 'ASC' } },
    });
    return invoice && (await this.addDetails([invoice]))[0];
  }

  async findByReportIds(reportIds: string[], labId: string): Promise<Invoice[]> {
    return this.invoiceRepo.findBy({ reportId: In(reportIds), labId });
  }

  async findPage(labId: string, { search, status, method }: FindInvoicesFilter, page: PageRequest): Promise<Page<Invoice>> {
    const query = this.invoiceRepo
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .leftJoinAndSelect('invoice.payments', 'payments')
      .where('invoice.lab_id = :labId', { labId })
      .orderBy('invoice.createdAt', 'DESC')
      .addOrderBy('invoice.id')
      .addOrderBy('payments.paidAt', 'ASC');

    if (status) {
      query.andWhere('invoice.payment_status IN (:...statuses)', {
        statuses: STATUSES_OF_FILTER[status].map((paymentStatus) => PaymentStatusEnumMapper[paymentStatus]),
      });
    }
    if (method) {
      query.andWhere('EXISTS (SELECT 1 FROM invoice_payments p WHERE p.invoice_id = invoice.id AND p.payment_method = :method)', {
        method: PaymentMethodEnumMapper[method],
      });
    }
    if (search) {
      query.andWhere(MATCHES_SEARCH, { search: containing(search) });
    }

    const { data, total } = await fetchPage(query, page);
    return { data: await this.addDetails(data), total };
  }

  async takePayment(id: string, labId: string, payment: TakenPayment): Promise<Invoice | null> {
    return this.changePaid(id, labId, (invoice) => invoice.takePayment(payment));
  }

  async giveMoneyBack(id: string, labId: string, payment: TakenPayment): Promise<Invoice | null> {
    return this.changePaid(id, labId, (invoice) => invoice.giveMoneyBack(payment));
  }

  async findPayments(labId: string, { search, startDate }: FindPaymentsFilter, page: PageRequest): Promise<Page<InvoicePayment>> {
    const query = this.dataSource
      .getRepository(InvoicePayment)
      .createQueryBuilder('payment')
      // Who paid must stay readable after the patient was deleted.
      .withDeleted()
      .innerJoinAndSelect('payment.invoice', 'invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .leftJoinAndSelect('invoice.patient', 'patient')
      .leftJoinAndSelect('payment.taker', 'taker')
      .where('payment.lab_id = :labId', { labId })
      .orderBy('payment.paidAt', 'DESC')
      .addOrderBy('payment.id');
    if (startDate) query.andWhere('payment.paid_at >= :since', { since: new Date(`${startDate.slice(0, 10)}T00:00:00+05:30`) });
    if (search) query.andWhere(MATCHES_SEARCH, { search: containing(search) });
    return fetchPage(query, page);
  }

  private async changePaid(id: string, labId: string, change: (invoice: Invoice) => InvoicePayment): Promise<Invoice | null> {
    const isChanged = await this.dataSource.transaction(async (manager) => {
      // Locked, so a second payment waits and then sees what the first one left to pay.
      const invoice = await manager.findOne(Invoice, { where: { id, labId }, lock: { mode: 'pessimistic_write' } });
      if (!invoice) return false;
      await manager.save([change(invoice), invoice]);
      return true;
    });
    return isChanged ? this.findById(id, labId) : null;
  }

  async create(data: Partial<Invoice>): Promise<Invoice> {
    const invoice = this.invoiceRepo.create(data);
    return this.invoiceRepo.save(invoice);
  }

  async generateInvoiceNumber(labId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.invoiceRepo
      .createQueryBuilder('invoice')
      .where('invoice.lab_id = :labId', { labId })
      .getCount();

    let seq = count + 1;
    let candidate = `INV-${year}-${String(seq).padStart(4, '0')}`;
    while (await this.invoiceRepo.findOne({ where: { labId, invoiceNumber: candidate } })) {
      seq += 1;
      candidate = `INV-${year}-${String(seq).padStart(4, '0')}`;
    }
    return candidate;
  }
}
