import { Controller, Post, Body, Param } from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { GiveMoneyBackCommand } from './give-money-back.command';
import { GiveMoneyBackDto } from './give-money-back.dto';
import { GiveMoneyBackHandler } from './give-money-back.handler';

@Controller('invoices')
export class GiveMoneyBackController {
  constructor(private readonly handler: GiveMoneyBackHandler) {}

  @Roles(...FRONT_DESK_STAFF)
  @Post(':id/money-back')
  async handle(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: GiveMoneyBackDto) {
    return this.handler.execute(new GiveMoneyBackCommand(id, user.labId, user.profile.id, dto));
  }
}
