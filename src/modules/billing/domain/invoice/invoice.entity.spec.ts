import { PaymentMethodEnum } from './enums/payment-method.enum';
import { PaymentStatusEnum } from './enums/payment-status.enum';
import { MoreThanDueException } from './exceptions/more-than-due.exception';
import { Invoice, type TakenPayment } from './invoice.entity';

describe('Invoice payments', () => {
  /** As Postgres returns it: decimals are text. */
  const bill = (totalAmount = '500.00') =>
    Object.assign(new Invoice(), { id: 'bill-1', labId: 'lab-1', totalAmount, paidAmount: '0.00', paymentStatus: PaymentStatusEnum.UNPAID });
  const pay = (amount: number, changes: Partial<TakenPayment> = {}): TakenPayment => ({
    amount, paymentMethod: PaymentMethodEnum.CASH, paidAt: new Date('2026-12-21T10:00:00Z'), takenBy: 'profile-1', ...changes,
  });

  it('keeps the advance when the rest is paid later in another way', () => {
    const invoice = bill();
    const advance = invoice.takePayment(pay(200));
    expect([invoice.paymentStatus, invoice.amountDue()]).toEqual([PaymentStatusEnum.PARTIALLY_PAID, 300]);

    const rest = invoice.takePayment(pay(300, { paymentMethod: PaymentMethodEnum.UPI, paidAt: new Date('2026-12-23T10:00:00Z') }));
    expect([invoice.paymentStatus, invoice.amountDue(), invoice.paidAmount]).toEqual([PaymentStatusEnum.PAID, 0, 500]);
    expect(advance).toMatchObject({ invoiceId: 'bill-1', labId: 'lab-1', amount: 200, paymentMethod: 'CASH', paidAt: new Date('2026-12-21T10:00:00Z') });
    expect(rest).toMatchObject({ amount: 300, paymentMethod: 'UPI', paidAt: new Date('2026-12-23T10:00:00Z') });
  });

  it('refuses more than is due, and any payment on a paid bill', () => {
    const invoice = bill();
    expect(() => invoice.takePayment(pay(500.01))).toThrow(new MoreThanDueException(500));
    invoice.takePayment(pay(500));
    expect(() => invoice.takePayment(pay(1))).toThrow('already paid');
    expect(invoice.paidAmount).toBe(500);
  });

  it('adds up in paise', () => {
    const invoice = bill('0.30');
    invoice.takePayment(pay(0.1));
    invoice.takePayment(pay(0.2));
    expect([invoice.paidAmount, invoice.paymentStatus]).toEqual([0.3, PaymentStatusEnum.PAID]);
  });

  it('gives money back as a row of its own and asks for nothing more', () => {
    const invoice = bill();
    invoice.takePayment(pay(300));
    const back = invoice.giveMoneyBack(pay(200, { note: 'Test not done' }));
    expect(back).toMatchObject({ amount: -200, note: 'Test not done' });
    expect([invoice.paidAmount, invoice.paymentStatus, invoice.amountDue()]).toEqual([100, PaymentStatusEnum.REFUNDED, 0]);
    expect(() => invoice.giveMoneyBack(pay(100.01))).toThrow('Only ₹100 was paid');
  });
});
