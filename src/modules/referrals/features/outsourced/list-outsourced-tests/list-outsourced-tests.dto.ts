import { IsEnum, IsOptional } from 'class-validator';
import { OutsourcedTestStatusEnum } from 'src/modules/referrals/domain/outsourced/enums/outsourced-test-status.enum';
import { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';

export class ListOutsourcedTestsDto extends SearchPageQueryDto {
  @IsOptional()
  @IsEnum(OutsourcedTestStatusEnum)
  status?: OutsourcedTestStatusEnum;
}
