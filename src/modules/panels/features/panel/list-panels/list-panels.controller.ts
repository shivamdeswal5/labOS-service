import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListPanelsQuery } from './list-panels.query';
import { ListPanelsHandler } from './list-panels.handler';
import { TEST_CATALOG_EDITORS } from 'src/modules/labs/domain/profile/staff-access';
import type { PanelListItem } from './list-panels.response';

@Controller('panels')
export class ListPanelsController {
  constructor(private readonly handler: ListPanelsHandler) {}

  @Get()
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Query('category') category?: string,
  ): Promise<PanelListItem[]> {
    return this.handler.execute(new ListPanelsQuery(user.labId, TEST_CATALOG_EDITORS.includes(user.profile.role), category));
  }
}
