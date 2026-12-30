import { Controller, Get, Query } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListOutsourcedTestsHandler } from './list-outsourced-tests.handler';
import { ListOutsourcedTestsQuery } from './list-outsourced-tests.query';
import { ListOutsourcedTestsDto } from './list-outsourced-tests.dto';

@Controller('referrals/outsourced')
export class ListOutsourcedTestsController {
  constructor(private readonly handler: ListOutsourcedTestsHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Get()
  async list(@CurrentUser() user: AuthenticatedUser, @Query() dto: ListOutsourcedTestsDto) {
    return this.handler.execute(new ListOutsourcedTestsQuery(user.labId, dto));
  }
}
