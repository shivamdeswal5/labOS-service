import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsDateString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { TYPED_AGE } from 'src/modules/reports/domain/patient/patient-age';
import { IsNotInFuture } from 'src/modules/shared/decorators/is-not-in-future.decorator';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';

export class CreatePatientDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  patientNumber?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  /** Used only when the date of birth is not known. */
  @IsOptional()
  @Matches(TYPED_AGE, { message: 'Age must look like "38 YRS", "5 MOS" or "12 DAYS"' })
  age?: string | null;

  @IsOptional()
  @IsDateString()
  @IsNotInFuture()
  dateOfBirth?: string | null;

  @IsOptional()
  @IsEnum(SexEnum)
  sex?: SexEnum;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string | null;

  @IsOptional()
  @IsString()
  address?: string | null;
}
