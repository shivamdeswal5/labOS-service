import { Controller, Get, Query } from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListPaymentsQuery } from './list-payments.query';
import { ListPaymentsDto } from './list-payments.dto';
import { ListPaymentsHandler } from './list-payments.handler';

@Controller('billing/payments')
export class ListPaymentsController {
  constructor(private readonly handler: ListPaymentsHandler) {}

  @Roles(...FRONT_DESK_STAFF)
  @Get()
  async handle(@CurrentUser() user: AuthenticatedUser, @Query() dto: ListPaymentsDto) {
    return this.handler.execute(new ListPaymentsQuery(user.labId, dto));
  }
}
