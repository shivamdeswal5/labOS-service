import type { CashCount } from 'src/modules/billing/domain/cash-count/cash-count.entity';
import type { CashDrawer } from 'src/modules/billing/domain/cash-count/cash-drawer';
import type { DayReceipts } from 'src/modules/billing/domain/cash-count/interfaces/cash-count-repository.interface';

export function toCashCountResponse({ countedAt, countedAmount, expectedAmount, counter }: CashCount) {
  return { countedAt, countedAmount: Number(countedAmount), expectedAmount: Number(expectedAmount), countedByName: counter?.fullName ?? null };
}

export interface CashBookResponse {
  /** From the 1st of this month, and at least the last 7 days. Days without money are left out. */
  receipts: DayReceipts[];
  /** Today. */
  drawer: CashDrawer;
  /** Null until it is counted today. */
  countedToday: ReturnType<typeof toCashCountResponse> | null;
}
