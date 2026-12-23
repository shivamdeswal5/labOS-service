import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateMemberRegistrationDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  qualification?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  councilRegistrationNumber?: string | null;
}
