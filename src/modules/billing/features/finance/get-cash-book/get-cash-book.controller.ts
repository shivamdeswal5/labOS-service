import { Controller, Get } from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { GetCashBookQuery } from './get-cash-book.query';
import { GetCashBookHandler } from './get-cash-book.handler';

@Controller('billing/cash-book')
export class GetCashBookController {
  constructor(private readonly handler: GetCashBookHandler) {}

  @Roles(...FRONT_DESK_STAFF)
  @Get()
  async handle(@CurrentUser() user: AuthenticatedUser) {
    return this.handler.execute(new GetCashBookQuery(user.labId));
  }
}
