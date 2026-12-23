import { Controller, Get, Param } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { GetReportQuery } from './get-report.query';
import { GetReportHandler } from './get-report.handler';

@Controller('reports')
export class GetReportController {
  constructor(private readonly handler: GetReportHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Get(':id')
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') reportId: string,
  ) {
    const report = await this.handler.execute(new GetReportQuery(reportId, user.labId));
    const reportPanels = report.printedPanels().map((panel) => ({ reportId: report.id, panelId: panel.id, panel }));
    return { ...report, reportPanels };
  }
}
