import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsOptional,
  IsArray,
  ArrayMinSize,
  MaxLength,
  IsNumber,
  Min,
  IsEnum,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethodEnum } from 'src/modules/billing/domain/invoice/enums/payment-method.enum';

export class CreateReportBillingDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  /** What the patient pays now: an advance or everything. Never more than the bill. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  paidAmount?: number;

  @ValidateIf(({ paidAmount }: CreateReportBillingDto) => (paidAmount ?? 0) > 0)
  @IsEnum(PaymentMethodEnum)
  paymentMethod?: PaymentMethodEnum;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateReportDto {
  @IsUUID()
  @IsNotEmpty()
  patientId: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  reportNumber?: string;

  @IsOptional()
  @IsUUID()
  refByDoctorId?: string | null;

  @IsArray()
  @IsUUID(undefined, { each: true })
  @ArrayMinSize(1, { message: 'At least one panel is required' })
  panelIds: string[];

  @IsOptional()
  @IsString()
  remarks?: string | null;

  /** The home visit this sample comes from. */
  @IsOptional()
  @IsUUID()
  collectionId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateReportBillingDto)
  billing?: CreateReportBillingDto;
}
