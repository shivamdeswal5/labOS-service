import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateIf, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { NormalRangeTypeEnum } from 'src/modules/panels/domain/panel/enums/normal-range-type.enum';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { AreAgeRangesValid } from './are-age-ranges-valid.decorator';

export class GenderRangeDto {
  @IsNumber()
  min: number;

  @IsNumber()
  max: number;
}

export class AgeLimitDto {
  @IsInt()
  @Min(0)
  @Max(1000)
  value: number;

  @IsIn(['days', 'months', 'years'])
  unit: 'days' | 'months' | 'years';
}

/** Unlike IsOptional it refuses null, which would be compared as the number 0. */
const IfSent = () => ValidateIf((_, value) => value !== undefined);

export class AgeRangeDto {
  @IfSent()
  @IsIn([SexEnum.MALE, SexEnum.FEMALE])
  sex?: SexEnum.MALE | SexEnum.FEMALE;

  @IfSent()
  @ValidateNested()
  @Type(() => AgeLimitDto)
  from?: AgeLimitDto;

  @IfSent()
  @ValidateNested()
  @Type(() => AgeLimitDto)
  to?: AgeLimitDto;

  @IfSent()
  @IsNumber()
  min?: number;

  @IfSent()
  @IsNumber()
  max?: number;

  @IfSent()
  @IsNumber()
  panicLow?: number;

  @IfSent()
  @IsNumber()
  panicHigh?: number;
}

export class StructuredNormalRangeDto {
  @IsEnum(NormalRangeTypeEnum, {
    message: 'Type must be numeric, text, gender_specific or by_age',
  })
  type: NormalRangeTypeEnum;

  @IsOptional()
  @IsNumber()
  min?: number;

  @IsOptional()
  @IsNumber()
  max?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => GenderRangeDto)
  male?: GenderRangeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => GenderRangeDto)
  female?: GenderRangeDto;

  @IsOptional()
  @IsString()
  text?: string;

  @ValidateIf(({ type }: StructuredNormalRangeDto) => type === NormalRangeTypeEnum.BY_AGE)
  @IsArray()
  @ArrayNotEmpty({ message: 'Add at least one range' })
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => AgeRangeDto)
  @AreAgeRangesValid()
  ages?: AgeRangeDto[];

  @IsOptional()
  @IsNumber()
  panicLow?: number;

  @IsOptional()
  @IsNumber()
  panicHigh?: number;
}
