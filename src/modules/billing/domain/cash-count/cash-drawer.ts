import { labDate } from 'src/modules/shared/domain/lab-day';
import type { CashCount } from './cash-count.entity';

/** Cash that came in and went out on one day. */
export interface CashMoved {
  received: number;
  spent: number;
}

export interface CashDrawer extends CashMoved {
  openingAmount: number;
  expectedAmount: number;
}

const toPaise = (amount: number | string) => Math.round(Number(amount) * 100);

export const drawerOf = (openingAmount: number, { received, spent }: CashMoved): CashDrawer => ({
  openingAmount,
  received,
  spent,
  expectedAmount: (toPaise(openingAmount) + toPaise(received) - toPaise(spent)) / 100,
});

/** The morning's cash: as typed at today's last count, or else what the last count of an earlier day left in the drawer. */
export function openingAmountFrom(lastCount: CashCount | null, now: Date): number {
  if (!lastCount) return 0;
  return Number(labDate(lastCount.countedAt) === labDate(now) ? lastCount.openingAmount : lastCount.countedAmount);
}
