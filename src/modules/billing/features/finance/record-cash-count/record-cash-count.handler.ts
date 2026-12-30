import { Inject, Injectable } from '@nestjs/common';
import { drawerOf } from 'src/modules/billing/domain/cash-count/cash-drawer';
import {
  CASH_COUNT_REPOSITORY_TOKEN,
  ICashCountRepository,
} from 'src/modules/billing/domain/cash-count/interfaces/cash-count-repository.interface';
import { RecordCashCountCommand } from './record-cash-count.command';

@Injectable()
export class RecordCashCountHandler {
  constructor(
    @Inject(CASH_COUNT_REPOSITORY_TOKEN)
    private readonly cashCountRepository: ICashCountRepository,
  ) {}

  /** What should be there is worked out here and kept, so a payment changed later cannot hide a difference. */
  async execute({ labId, counter, dto }: RecordCashCountCommand) {
    const now = new Date();
    const { openingAmount, countedAmount } = dto;
    const { expectedAmount } = drawerOf(openingAmount, await this.cashCountRepository.sumCashMovedToday(labId, now));
    await this.cashCountRepository.create({ labId, countedAt: now, countedBy: counter.id, openingAmount, countedAmount, expectedAmount });
    return { countedAt: now, countedAmount, expectedAmount, countedByName: counter.fullName };
  }
}
