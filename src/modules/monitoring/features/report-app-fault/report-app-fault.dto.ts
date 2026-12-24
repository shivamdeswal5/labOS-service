import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReportAppFaultDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message: string;

  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  stack?: string;

  @IsString()
  @MaxLength(2000)
  path: string;
}
