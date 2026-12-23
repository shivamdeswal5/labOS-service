import {
  Controller,
  Patch,
  Param,
  Body,
  ParseUUIDPipe,
} from '@nestjs/common';
import { HOME_COLLECTION_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { UpdateCollectionStatusHandler } from './update-collection-status.handler';
import { UpdateCollectionStatusCommand } from './update-collection-status.command';
import { UpdateCollectionStatusDto } from './update-collection-status.dto';

@Controller('collections')
export class UpdateCollectionStatusController {
  constructor(private readonly handler: UpdateCollectionStatusHandler) { }

  @Roles(...HOME_COLLECTION_STAFF)
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCollectionStatusDto,
  ) {
    return this.handler.execute(
      new UpdateCollectionStatusCommand(user.labId, id, dto),
    );
  }
}
