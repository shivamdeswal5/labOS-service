import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import {
  SIGNATURE_IMAGE_MAX_LENGTH,
  SIGNATURE_IMAGE_PATTERN,
} from 'src/modules/labs/domain/profile/signature-image';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  qualification?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(SIGNATURE_IMAGE_MAX_LENGTH, { message: 'The signature image is too large.' })
  @Matches(SIGNATURE_IMAGE_PATTERN, { message: 'The signature must be a PNG or JPEG image.' })
  signatureUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  councilRegistrationNumber?: string | null;
}
