import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AdminRefusePaymentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  reason: string;
}
