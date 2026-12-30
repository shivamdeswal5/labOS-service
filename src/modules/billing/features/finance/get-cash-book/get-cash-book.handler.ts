import { Inject, Injectable } from '@nestjs/common';
import { drawerOf, openingAmountFrom } from 'src/modules/billing/domain/cash-count/cash-drawer';
import {
  CASH_COUNT_REPOSITORY_TOKEN,
  ICashCountRepository,
} from 'src/modules/billing/domain/cash-count/interfaces/cash-count-repository.interface';
import { labDate, startOfLabDay, startOfLabMonth } from 'src/modules/shared/domain/lab-day';
import { GetCashBookQuery } from './get-cash-book.query';
import { type CashBookResponse, toCashCountResponse } from './get-cash-book.response';

const SIX_DAYS_MS = 6 * 24 * 60 * 60 * 1000;

@Injectable()
export class GetCashBookHandler {
  constructor(
    @Inject(CASH_COUNT_REPOSITORY_TOKEN)
    private readonly cashCountRepository: ICashCountRepository,
  ) {}

  /** What came in day by day, and what should be in the drawer now. */
  async execute({ labId }: GetCashBookQuery): Promise<CashBookResponse> {
    const now = new Date();
    const lastWeek = startOfLabDay(new Date(now.getTime() - SIX_DAYS_MS));
    const thisMonth = startOfLabMonth(now);
    const [receipts, moved, lastCount] = await Promise.all([
      this.cashCountRepository.sumReceiptsByDay(labId, lastWeek < thisMonth ? lastWeek : thisMonth),
      this.cashCountRepository.sumCashMovedToday(labId, now),
      this.cashCountRepository.findLatest(labId),
    ]);
    const isCountedToday = lastCount !== null && labDate(lastCount.countedAt) === labDate(now);
    return {
      receipts,
      drawer: drawerOf(openingAmountFrom(lastCount, now), moved),
      countedToday: isCountedToday ? toCashCountResponse(lastCount) : null,
    };
  }
}
