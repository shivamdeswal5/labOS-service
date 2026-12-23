import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import { Patient } from 'src/modules/reports/domain/patient/patient.entity';
import {
  IInvoiceRepository,
  FindInvoicesFilter,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import {
  PaymentStatusEnum,
  PaymentStatusEnumMapper,
} from 'src/modules/billing/domain/invoice/enums/payment-status.enum';

@Injectable()
export class InvoiceRepository implements IInvoiceRepository {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepo: Repository<Invoice>,
    private readonly dataSource: DataSource,
  ) { }

  private async hydratePatientDetails(invoices: Invoice[]): Promise<Invoice[]> {
    if (invoices.length === 0) return invoices;

    const patientIds = [
      ...new Set(invoices.map((inv) => inv.patientId).filter(Boolean)),
    ];
    if (patientIds.length === 0) return invoices;

    // Deleted patients are included: their old invoices must still show who was billed.
    const patients = await this.dataSource.getRepository(Patient).find({ where: { id: In(patientIds) }, withDeleted: true });
    const patientMap = new Map(patients.map((patient) => [patient.id, patient]));

    for (const invoice of invoices) {
      const patient = patientMap.get(invoice.patientId) ?? null;
      Object.assign(invoice, {
        patient,
        patientName: patient?.name ?? null,
        patientMrn: patient?.patientNumber ?? null,
        patientPhone: patient?.phone ?? null,
        testsBilled: (invoice.items ?? []).map((item) => item.description).join(', '),
      });
    }

    return invoices;
  }

  async findById(id: string, labId: string): Promise<Invoice | null> {
    const inv = await this.invoiceRepo.findOne({
      where: { id, labId },
      relations: { items: true },
    });
    if (!inv) return null;
    const hydrated = await this.hydratePatientDetails([inv]);
    return hydrated[0];
  }

  async findByReportId(reportId: string, labId: string): Promise<Invoice | null> {
    const inv = await this.invoiceRepo.findOne({
      where: { reportId, labId },
      relations: { items: true },
    });
    if (!inv) return null;
    const hydrated = await this.hydratePatientDetails([inv]);
    return hydrated[0];
  }

  async findByLabId(
    labId: string,
    filter?: FindInvoicesFilter,
  ): Promise<Invoice[]> {
    const query = this.invoiceRepo
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .where('invoice.lab_id = :labId', { labId })
      .andWhere('invoice.deleted_at IS NULL');

    if (filter?.status !== undefined) {
      const statusVal =
        typeof filter.status === 'string'
          ? (PaymentStatusEnumMapper[filter.status as PaymentStatusEnum] ??
            filter.status)
          : filter.status;
      query.andWhere('invoice.payment_status = :status', { status: statusVal });
    }

    if (filter?.patientId) {
      query.andWhere('invoice.patient_id = :patientId', {
        patientId: filter.patientId,
      });
    }

    if (filter?.reportId) {
      query.andWhere('invoice.report_id = :reportId', {
        reportId: filter.reportId,
      });
    }

    const invoices = await query
      .orderBy('invoice.created_at', 'DESC')
      .getMany();

    return this.hydratePatientDetails(invoices);
  }

  async save(invoice: Invoice): Promise<Invoice> {
    return this.invoiceRepo.save(invoice);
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
