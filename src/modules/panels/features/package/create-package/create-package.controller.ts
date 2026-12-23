import { Controller, Post, Body } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { CreatePackageDto } from './create-package.dto';
import { CreatePackageCommand } from './create-package.command';
import { CreatePackageHandler } from './create-package.handler';
import { TestPackage } from 'src/modules/panels/domain/package/test-package.entity';

@Controller('panels/packages')
export class CreatePackageController {
  constructor(private readonly handler: CreatePackageHandler) {}

  @Roles(...LAB_OWNER)
  @Post()
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePackageDto,
  ): Promise<TestPackage> {
    return this.handler.execute(new CreatePackageCommand(user.labId, dto));
  }
}
