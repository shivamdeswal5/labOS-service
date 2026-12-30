import { Controller, Get, Query } from '@nestjs/common';
import { HOME_COLLECTION_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { ListCollectionsHandler } from './list-collections.handler';
import { ListCollectionsQuery } from './list-collections.query';
import { ListCollectionsDto } from './list-collections.dto';

@Controller('collections')
export class ListCollectionsController {
  constructor(private readonly handler: ListCollectionsHandler) {}

  @Roles(...HOME_COLLECTION_STAFF)
  @Get()
  async list(@CurrentUser() user: AuthenticatedUser, @Query() dto: ListCollectionsDto) {
    return this.handler.execute(new ListCollectionsQuery(user.labId, dto));
  }
}
