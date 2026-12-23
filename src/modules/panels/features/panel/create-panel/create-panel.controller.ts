import { Controller, Post, Body } from '@nestjs/common';
import { TEST_CATALOG_EDITORS } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { CreatePanelDto } from './create-panel.dto';
import { CreatePanelCommand } from './create-panel.command';
import { CreatePanelHandler } from './create-panel.handler';
import { TestPanel } from 'src/modules/panels/domain/panel/test-panel.entity';

@Controller('panels')
export class CreatePanelController {
  constructor(private readonly handler: CreatePanelHandler) {}

  @Roles(...TEST_CATALOG_EDITORS)
  @Post()
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePanelDto,
  ): Promise<TestPanel> {
    return this.handler.execute(new CreatePanelCommand(user.labId, dto));
  }
}
