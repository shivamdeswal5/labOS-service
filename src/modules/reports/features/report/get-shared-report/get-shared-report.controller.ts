import { Controller, Get, Param } from '@nestjs/common';
import { Public } from 'src/modules/shared/decorators/public.decorator';
import { GetSharedReportHandler } from './get-shared-report.handler';
import type { SharedReportResponse } from './get-shared-report.response';
import { GetSharedReportQuery } from './get-shared-report.query';

@Controller('reports')
export class GetSharedReportController {
  constructor(private readonly handler: GetSharedReportHandler) {}

  @Public()
  @Get('share/:token')
  async getSharedReport(@Param('token') token: string): Promise<SharedReportResponse> {
    return this.handler.execute(new GetSharedReportQuery(token));
  }
}
