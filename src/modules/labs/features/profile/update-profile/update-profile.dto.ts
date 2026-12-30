import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import {
  STORED_IMAGE_MAX_LENGTH,
  STORED_IMAGE_PATTERN,
} from 'src/modules/labs/domain/stored-image';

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
  @MaxLength(STORED_IMAGE_MAX_LENGTH, { message: 'The signature image is too large.' })
  @Matches(STORED_IMAGE_PATTERN, { message: 'The signature must be a PNG or JPEG image.' })
  signatureUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  councilRegistrationNumber?: string | null;
}
