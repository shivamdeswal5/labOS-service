import { IsNotEmpty, IsString } from 'class-validator';

export class AdminPurgeTestDataDto {
  /** The lab's name, typed by hand. */
  @IsString()
  @IsNotEmpty()
  confirmation: string;
}
