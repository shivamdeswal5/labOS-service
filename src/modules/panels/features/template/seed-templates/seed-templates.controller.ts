import { Controller, Post, Body } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { SeedTemplatesDto } from './seed-templates.dto';
import { SeedTemplatesCommand } from './seed-templates.command';
import { SeedTemplatesHandler } from './seed-templates.handler';
import { TestPanel } from 'src/modules/panels/domain/panel/test-panel.entity';

@Controller('panels/templates')
export class SeedTemplatesController {
  constructor(private readonly handler: SeedTemplatesHandler) {}

  @Roles(...LAB_OWNER)
  @Post('seed')
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SeedTemplatesDto,
  ): Promise<TestPanel[]> {
    return this.handler.execute(new SeedTemplatesCommand(user.labId, dto));
  }
}
