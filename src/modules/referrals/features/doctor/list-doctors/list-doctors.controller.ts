import { Controller, Get, Query } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListDoctorsHandler } from './list-doctors.handler';
import { ListDoctorsQuery } from './list-doctors.query';

@Controller('referrals/doctors')
export class ListDoctorsController {
  constructor(private readonly handler: ListDoctorsHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
  ) {
    return this.handler.execute(new ListDoctorsQuery(user.labId, search));
  }
}
