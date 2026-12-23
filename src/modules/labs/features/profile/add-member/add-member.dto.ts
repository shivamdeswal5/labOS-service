import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';

export class AddMemberDto {
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254)
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Full name is required' })
  @MinLength(2)
  @MaxLength(100)
  fullName: string;

  @IsIn([RoleEnum.TECHNICIAN, RoleEnum.PATHOLOGIST, RoleEnum.PHLEBOTOMIST], {
    message: 'Role must be TECHNICIAN, PATHOLOGIST, or PHLEBOTOMIST',
  })
  role: RoleEnum.TECHNICIAN | RoleEnum.PATHOLOGIST | RoleEnum.PHLEBOTOMIST;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  qualification?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  councilRegistrationNumber?: string | null;
}
