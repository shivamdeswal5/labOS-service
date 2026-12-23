import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { HOME_COLLECTION_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { GetCollectionHandler } from './get-collection.handler';
import { GetCollectionQuery } from './get-collection.query';

@Controller('collections')
export class GetCollectionController {
  constructor(private readonly handler: GetCollectionHandler) { }

  @Roles(...HOME_COLLECTION_STAFF)
  @Get(':id')
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.handler.execute(new GetCollectionQuery(user.labId, id));
  }
}
