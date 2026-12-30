import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { ExpenseCategoryEnum } from 'src/modules/billing/domain/expense/enums/expense-category.enum';
import { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';

export class ListExpensesDto extends SearchPageQueryDto {
  @IsOptional()
  @IsEnum(ExpenseCategoryEnum)
  category?: ExpenseCategoryEnum;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
