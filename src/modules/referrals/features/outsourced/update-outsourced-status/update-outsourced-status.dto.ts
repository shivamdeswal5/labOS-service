import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsNumber, IsString, MaxLength, Min } from 'class-validator';
import { OutsourcedTestStatusEnum } from 'src/modules/referrals/domain/outsourced/enums/outsourced-test-status.enum';

export class UpdateOutsourcedStatusDto {
  @IsEnum(OutsourcedTestStatusEnum)
  status: OutsourcedTestStatusEnum;

  /** Must be true to save a result: the name on the other lab's report was compared with the patient's. */
  @IsOptional()
  @IsBoolean()
  isNameChecked?: boolean;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  referenceLabName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  courierName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  courierTrackingNumber?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  resultSummary?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  referenceLabReportId?: string;
}
