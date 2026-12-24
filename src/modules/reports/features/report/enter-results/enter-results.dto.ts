import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ResultValueDto {
  @IsUUID()
  @IsNotEmpty()
  parameterId: string;

  @IsString()
  @IsNotEmpty()
  value: string;

  @IsOptional()
  @IsString()
  remarks?: string | null;
}

export class EnterResultsDto {
  /** All results of the report: one that is missing here is removed. Empty clears the draft. */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ResultValueDto)
  values: ResultValueDto[];

  @IsOptional()
  @IsString()
  remarks?: string | null;
}

