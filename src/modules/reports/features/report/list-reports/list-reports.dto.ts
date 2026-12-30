import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';

export class ListReportsDto extends SearchPageQueryDto {
  @IsOptional()
  @IsEnum(ReportStatusEnum)
  status?: ReportStatusEnum;

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  isAbnormalOnly?: boolean;

  /** Only what this doctor sent. */
  @IsOptional()
  @IsUUID()
  doctorId?: string;
}
