import type { PaymentMethodEnum } from '../../invoice/enums/payment-method.enum';
import type { CashCount } from '../cash-count.entity';
import type { CashMoved } from '../cash-drawer';

export const CASH_COUNT_REPOSITORY_TOKEN = Symbol('ICashCountRepository');

/** Money received on one day in one way. Money given back is taken off. */
export interface DayReceipts {
  /** The day at the lab, "2026-12-24". */
  date: string;
  paymentMethod: PaymentMethodEnum;
  amount: number;
}

export interface ICashCountRepository {
  /** With the person who counted. */
  findLatest(labId: string): Promise<CashCount | null>;
  create(data: Partial<CashCount>): Promise<CashCount>;
  sumCashMovedToday(labId: string, now: Date): Promise<CashMoved>;
  sumReceiptsByDay(labId: string, since: Date): Promise<DayReceipts[]>;
}
