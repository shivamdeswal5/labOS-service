import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomBytes } from 'crypto';
import { DataSource } from 'typeorm';
import { CreateReportCommand } from './create-report.command';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { ReportPanel } from 'src/modules/reports/domain/report/report-panel.entity';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import {
  IPatientRepository,
  PATIENT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/patient/interfaces/patient.repository.interface';
import {
  IInvoiceRepository,
  INVOICE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import { InvoiceItem } from 'src/modules/billing/domain/invoice/invoice-item.entity';
import { PaymentStatusEnum } from 'src/modules/billing/domain/invoice/enums/payment-status.enum';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { SampleStatusEnum } from 'src/modules/reports/domain/report/enums/sample-status.enum';
import { CollectionRequest } from 'src/modules/collections/domain/collection/collection-request.entity';
import { ReportChangedEvent } from 'src/modules/reports/events/report-changed.event';

@Injectable()
export class CreateReportHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(PATIENT_REPOSITORY_TOKEN)
    private readonly patientRepository: IPatientRepository,
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(command: CreateReportCommand): Promise<Report> {
    const { labId, userId, dto } = command;

    const patient = await this.patientRepository.findById(dto.patientId, labId);
    if (!patient) {
      throw new EntityNotFoundException('Patient', dto.patientId);
    }

    let reportNumber = dto.reportNumber?.trim();
    if (!reportNumber) {
      reportNumber = await this.reportRepository.generateNextReportNumber(labId);
    } else if (await this.reportRepository.hasReportNumber(labId, reportNumber)) {
      throw new EntityConflictException(`Report number '${reportNumber}' already exists in this lab`);
    }

    const shareToken = randomBytes(32).toString('hex');

    const created = await this.dataSource.transaction(async (manager) => {
      // Locked, so two people pressing Register at once cannot both succeed.
      const visit = dto.collectionId
        ? await manager.findOne(CollectionRequest, { where: { id: dto.collectionId, labId }, lock: { mode: 'pessimistic_write' }, loadEagerRelations: false })
        : null;
      if (dto.collectionId && !visit) throw new EntityNotFoundException('CollectionRequest', dto.collectionId);

      const report = manager.create(Report, {
        labId,
        patientId: dto.patientId,
        reportNumber,
        refByDoctorId: dto.refByDoctorId ?? null,
        status: ReportStatusEnum.DRAFT,
        sampleStatus: SampleStatusEnum.COLLECTED,
        remarks: dto.remarks ?? null,
        shareToken,
        sampleCollectedAt: visit?.collectedAt ?? new Date(),
      });
      const savedReport = await manager.save(report);
      if (visit) {
        visit.register(savedReport.id);
        visit.patientId = dto.patientId;
        await manager.save(visit);
      }

      await manager.save(dto.panelIds.map((panelId) => manager.create(ReportPanel, { reportId: savedReport.id, panelId })));

      const reportWithPanels = await manager.findOneOrFail(Report, {
        where: { id: savedReport.id },
        relations: {
          patient: true,
          reportPanels: { panel: true },
        },
      });

      // ─── ORDER-TO-CASH INVOICING ───────────────────────────────────────────────
      // Generate sequential invoice number within this transaction
      const year = new Date().getFullYear();
      const count = await manager.count(Invoice, { where: { labId } });
      let seq = count + 1;
      let invoiceNumber = `INV-${year}-${String(seq).padStart(4, '0')}`;
      while (await manager.findOne(Invoice, { where: { labId, invoiceNumber } })) {
        seq += 1;
        invoiceNumber = `INV-${year}-${String(seq).padStart(4, '0')}`;
      }

      const items = reportWithPanels.reportPanels.map(({ panel }) => {
        const price = Number(panel.price);
        return manager.create(InvoiceItem, { description: panel.name, unitPrice: price, quantity: 1, total: price });
      });
      const subtotal = items.reduce((sum, { total }) => sum + total, 0);
      const { discount: enteredDiscount = 0, paidAmount = 0, paymentMethod, notes } = dto.billing ?? {};
      const discount = Math.min(enteredDiscount, subtotal);
      const totalAmount = subtotal - discount;

      const invoice = manager.create(Invoice, {
        labId,
        patientId: dto.patientId,
        reportId: savedReport.id,
        invoiceNumber,
        subtotal,
        discount,
        totalAmount,
        paymentStatus: totalAmount === 0 ? PaymentStatusEnum.PAID : PaymentStatusEnum.UNPAID,
        notes: notes ?? null, // printed on the patient's bill
        items,
      });
      const savedInvoice = await manager.save(invoice);
      if (paidAmount > 0 && paymentMethod) {
        await manager.save([savedInvoice.takePayment({ amount: paidAmount, paymentMethod, takenBy: userId, paidAt: new Date() }), savedInvoice]);
      }
      const loadedInvoice = await manager.findOne(Invoice, { where: { id: savedInvoice.id }, relations: { items: true, payments: true } });

      (reportWithPanels as unknown as { invoice: unknown }).invoice = loadedInvoice;
      return reportWithPanels;
    });
    this.eventEmitter.emit(ReportChangedEvent.eventName, new ReportChangedEvent(created.id, labId));
    return created;
  }
}
