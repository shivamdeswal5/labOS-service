import { Controller, Post, Body } from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { CreateDoctorHandler } from './create-doctor.handler';
import { CreateDoctorCommand } from './create-doctor.command';
import { CreateDoctorDto } from './create-doctor.dto';

@Controller('referrals/doctors')
export class CreateDoctorController {
  constructor(private readonly handler: CreateDoctorHandler) {}

  @Roles(...FRONT_DESK_STAFF)
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDoctorDto,
  ) {
    return this.handler.execute(new CreateDoctorCommand(user.labId, dto));
  }
}
