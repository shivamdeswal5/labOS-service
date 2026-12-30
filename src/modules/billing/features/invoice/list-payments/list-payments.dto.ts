import { IsDateString, IsOptional } from 'class-validator';
import { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';

export class ListPaymentsDto extends SearchPageQueryDto {
  /** The first day at the lab, "2026-12-01". */
  @IsOptional()
  @IsDateString()
  startDate?: string;
}
