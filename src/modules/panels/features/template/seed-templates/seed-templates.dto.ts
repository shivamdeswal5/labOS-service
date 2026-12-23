import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsNumber, IsOptional, IsUUID, Min, ValidateNested } from 'class-validator';

export class TemplatePriceDto {
  @IsUUID('4')
  templateId: string;

  @IsNumber()
  @Min(0)
  price: number;
}

export class SeedTemplatesDto {
  @IsArray()
  @IsUUID('4', { each: true, message: 'Template ID must be a valid UUID' })
  @ArrayNotEmpty({ message: 'Select at least one panel template to seed' })
  templateIds: string[];

  /** The lab's own prices. A template without one gets its default price. */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TemplatePriceDto)
  prices?: TemplatePriceDto[];
}
