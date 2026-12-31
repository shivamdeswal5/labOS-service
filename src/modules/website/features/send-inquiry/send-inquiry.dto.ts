import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { SamplesPerDayEnum } from '../../domain/inquiry/enums/samples-per-day.enum';

export class SendInquiryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  labName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  country: string;

  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsEnum(SamplesPerDayEnum)
  samplesPerDay: SamplesPerDayEnum;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;
}
