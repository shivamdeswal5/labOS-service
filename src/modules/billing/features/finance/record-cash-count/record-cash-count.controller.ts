import { Controller, Post, Body } from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { RecordCashCountCommand } from './record-cash-count.command';
import { RecordCashCountDto } from './record-cash-count.dto';
import { RecordCashCountHandler } from './record-cash-count.handler';

@Controller('billing/cash-counts')
export class RecordCashCountController {
  constructor(private readonly handler: RecordCashCountHandler) {}

  @Roles(...FRONT_DESK_STAFF)
  @Post()
  async handle(@CurrentUser() user: AuthenticatedUser, @Body() dto: RecordCashCountDto) {
    return this.handler.execute(new RecordCashCountCommand(user.labId, user.profile, dto));
  }
}
