import { Controller, Patch, Param, Body } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { UpdateExpenseHandler } from './update-expense.handler';
import { UpdateExpenseCommand } from './update-expense.command';
import { UpdateExpenseDto } from './update-expense.dto';

@Controller('expenses')
export class UpdateExpenseController {
  constructor(private readonly handler: UpdateExpenseHandler) { }

  @Roles(...LAB_OWNER)
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateExpenseDto,
  ) {
    return this.handler.execute(
      new UpdateExpenseCommand(id, user.labId, dto),
    );
  }
}
