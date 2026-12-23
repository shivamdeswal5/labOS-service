import { IsNotEmpty, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class RecordWhatsAppOpenedDto {
  @IsUUID()
  reportId: string;

  @Matches(/^\+\d{10,15}$/, { message: 'Phone number must include the country code, for example +919812345678' })
  destination: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  message: string;
}
