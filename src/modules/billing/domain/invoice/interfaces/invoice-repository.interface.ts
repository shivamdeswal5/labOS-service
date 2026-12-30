import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { Invoice, type TakenPayment } from '../invoice.entity';
import type { InvoicePayment } from '../invoice-payment.entity';
import { InvoicePaymentFilterEnum } from '../enums/invoice-payment-filter.enum';
import { PaymentMethodEnum } from '../enums/payment-method.enum';

export const INVOICE_REPOSITORY_TOKEN = Symbol('IInvoiceRepository');

export interface FindInvoicesFilter {
  /** Bill number, a test on the bill, or the patient's name, phone or number. */
  search?: string;
  status?: InvoicePaymentFilterEnum;
  /** Bills with at least one payment made this way. */
  method?: PaymentMethodEnum;
}

export interface FindPaymentsFilter {
  /** Like the search of the bills. */
  search?: string;
  /** The first day at the lab, "2026-12-01". */
  startDate?: string;
}

export interface IInvoiceRepository {
  findById(id: string, labId: string): Promise<Invoice | null>;
  findByReportId(reportId: string, labId: string): Promise<Invoice | null>;
  /** Without items, payments and patient. */
  findByReportIds(reportIds: string[], labId: string): Promise<Invoice[]>;
  /** Newest first. */
  findPage(labId: string, filter: FindInvoicesFilter, page: PageRequest): Promise<Page<Invoice>>;
  /** Null when the lab has no such bill. Two payments at the same moment are taken one after the other. */
  takePayment(id: string, labId: string, payment: TakenPayment): Promise<Invoice | null>;
  /** Null when the lab has no such bill. */
  giveMoneyBack(id: string, labId: string, payment: TakenPayment): Promise<Invoice | null>;
  /** With the bill, its patient and the person who took the money. Newest first. */
  findPayments(labId: string, filter: FindPaymentsFilter, page: PageRequest): Promise<Page<InvoicePayment>>;
  create(data: Partial<Invoice>): Promise<Invoice>;
  generateInvoiceNumber(labId: string): Promise<string>;
}
