import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';

/** Only what is given changes. */
export class UpdateMemberDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsIn([RoleEnum.TECHNICIAN, RoleEnum.PATHOLOGIST, RoleEnum.PHLEBOTOMIST], {
    message: 'Role must be TECHNICIAN, PATHOLOGIST, or PHLEBOTOMIST',
  })
  role?: RoleEnum.TECHNICIAN | RoleEnum.PATHOLOGIST | RoleEnum.PHLEBOTOMIST;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  qualification?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  councilRegistrationNumber?: string | null;

  /** False removes the person from the lab: they cannot sign in any more. True lets them back in. */
  @IsOptional()
  @IsBoolean()
  hasAccess?: boolean;
}
