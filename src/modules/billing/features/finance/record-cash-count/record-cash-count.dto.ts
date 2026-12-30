import { IsNumber, Max, Min } from 'class-validator';

const MOST_CASH = 9_999_999;

export class RecordCashCountDto {
  /** In the drawer before the first patient. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MOST_CASH)
  openingAmount: number;

  /** In the drawer now. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MOST_CASH)
  countedAmount: number;
}
