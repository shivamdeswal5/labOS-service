import { Controller, HttpCode, HttpStatus, Inject, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { SuperAdminGuard } from 'src/modules/shared/guards/super-admin.guard';
import {
  APP_FAULT_REPOSITORY_TOKEN,
  type IAppFaultRepository,
} from '../../domain/app-fault/interfaces/app-fault.repository.interface';

@Controller('monitoring/admin/faults')
@UseGuards(SuperAdminGuard)
export class AdminResolveFaultController {
  constructor(@Inject(APP_FAULT_REPOSITORY_TOKEN) private readonly faults: IAppFaultRepository) {}

  @Post(':id/resolve')
  @HttpCode(HttpStatus.NO_CONTENT)
  async execute(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    if (!(await this.faults.resolve(id))) throw new EntityNotFoundException('Fault', id);
  }
}
