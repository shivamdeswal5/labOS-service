import { Controller, Get, Query } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListPatientsQuery } from './list-patients.query';
import { ListPatientsHandler } from './list-patients.handler';
import { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';

@Controller('patients')
export class ListPatientsController {
  constructor(private readonly handler: ListPatientsHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Get()
  async execute(@CurrentUser() user: AuthenticatedUser, @Query() dto: SearchPageQueryDto) {
    return this.handler.execute(new ListPatientsQuery(user.labId, dto));
  }
}
