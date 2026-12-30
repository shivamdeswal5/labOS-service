import type { InvoicePayment } from 'src/modules/billing/domain/invoice/invoice-payment.entity';
import type { Page } from 'src/modules/shared/domain/common/page';

/** Money received, or given back when the amount is negative. */
export function toPaymentListItem({ id, invoiceId, amount, paymentMethod, paidAt, note, taker, invoice }: InvoicePayment) {
  return {
    id,
    invoiceId,
    amount: Number(amount),
    paymentMethod,
    paidAt,
    note,
    takenByName: taker?.fullName ?? null,
    patientName: invoice.patient?.name ?? null,
    testsBilled: invoice.items.map(({ description }) => description).join(', '),
    /** Still to pay on the bill. */
    amountDue: invoice.amountDue(),
  };
}

export type ListPaymentsResponse = Page<ReturnType<typeof toPaymentListItem>>;
