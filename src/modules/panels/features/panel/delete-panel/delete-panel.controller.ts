import { Controller, Delete, Param } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { DeletePanelCommand } from './delete-panel.command';
import { DeletePanelHandler } from './delete-panel.handler';

@Controller('panels')
export class DeletePanelController {
  constructor(private readonly handler: DeletePanelHandler) {}

  @Roles(...LAB_OWNER)
  @Delete(':id')
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    await this.handler.execute(new DeletePanelCommand(user.labId, id));
    return { success: true, message: 'Panel deleted successfully' };
  }
}
