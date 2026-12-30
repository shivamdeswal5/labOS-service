import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SectionDto } from '../dtos/section.dto';

export class CreatePanelDto {
  @IsString()
  @IsNotEmpty({ message: 'Panel name is required' })
  @MinLength(2, { message: 'Panel name must be at least 2 characters' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Category is required' })
  @MinLength(2)
  category: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  code?: string | null;

  /** One entry for each tube or container. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(200, { each: true })
  specimens?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  tatMinutes?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number | null;

  @IsOptional()
  @IsBoolean()
  isOffered?: boolean;

  @IsOptional()
  @IsBoolean()
  needsFasting?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder: number = 0;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionDto)
  sections: SectionDto[] = [];
}
