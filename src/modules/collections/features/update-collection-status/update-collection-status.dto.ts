import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsEnum, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min, ValidateIf, ValidateNested } from 'class-validator';
import { PaymentMethodEnum } from 'src/modules/billing/domain/invoice/enums/payment-method.enum';
import { CollectionStatusEnum } from '../../domain/collection/enums/collection-status.enum';

/** The steps of a visit. Assigning and cancelling have their own endpoints. */
export const VISIT_STEPS = [CollectionStatusEnum.IN_TRANSIT, CollectionStatusEnum.SAMPLE_COLLECTED, CollectionStatusEnum.DELIVERED_TO_LAB] as const;
export type VisitStep = (typeof VISIT_STEPS)[number];

const isTakingSamples = ({ status }: UpdateCollectionStatusDto) => status === CollectionStatusEnum.SAMPLE_COLLECTED;

export class TakenSampleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  specimen: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  barcode: string;
}

export class UpdateCollectionStatusDto {
  @IsIn(VISIT_STEPS)
  status: VisitStep;

  @ValidateIf(isTakingSamples)
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TakenSampleDto)
  samples?: TakenSampleDto[];

  @IsOptional()
  @IsBoolean()
  isFastingConfirmed?: boolean;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  advanceAmount?: number;

  @ValidateIf(({ advanceAmount }: UpdateCollectionStatusDto) => (advanceAmount ?? 0) > 0)
  @IsEnum(PaymentMethodEnum)
  advanceMethod?: PaymentMethodEnum;

  /** Only when the samples reach the lab. */
  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  missingSampleIds?: string[];
}
