import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { SuperAdminGuard } from 'src/modules/shared/guards/super-admin.guard';
import {
  APP_FAULT_REPOSITORY_TOKEN,
  type IAppFaultRepository,
  type ListedFault,
} from '../../domain/app-fault/interfaces/app-fault.repository.interface';

@Controller('monitoring/admin/faults')
@UseGuards(SuperAdminGuard)
export class AdminListFaultsController {
  constructor(@Inject(APP_FAULT_REPOSITORY_TOKEN) private readonly faults: IAppFaultRepository) {}

  @Get()
  async execute(): Promise<ListedFault[]> {
    return this.faults.findLatest();
  }
}
