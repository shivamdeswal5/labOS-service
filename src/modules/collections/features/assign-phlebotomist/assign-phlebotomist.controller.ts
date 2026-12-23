import {
  Controller,
  Patch,
  Param,
  Body,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { AssignPhlebotomistHandler } from './assign-phlebotomist.handler';
import { AssignPhlebotomistCommand } from './assign-phlebotomist.command';
import { AssignPhlebotomistDto } from './assign-phlebotomist.dto';

@Controller('collections')
export class AssignPhlebotomistController {
  constructor(private readonly handler: AssignPhlebotomistHandler) { }

  @Roles(...FRONT_DESK_STAFF)
  @Patch(':id/assign')
  async assign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignPhlebotomistDto,
  ) {
    return this.handler.execute(
      new AssignPhlebotomistCommand(user.labId, id, dto),
    );
  }
}
