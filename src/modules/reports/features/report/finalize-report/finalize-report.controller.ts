import { Controller, Post, Param } from '@nestjs/common';
import { REPORT_SIGNATORY_ROLES } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { FinalizeReportCommand } from './finalize-report.command';
import { FinalizeReportHandler } from './finalize-report.handler';
import { Report } from 'src/modules/reports/domain/report/report.entity';

@Controller('reports')
export class FinalizeReportController {
  constructor(private readonly handler: FinalizeReportHandler) {}

  @Roles(...REPORT_SIGNATORY_ROLES)
  @Post(':id/finalize')
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') reportId: string,
  ): Promise<Report> {
    return this.handler.execute(
      new FinalizeReportCommand(reportId, user.labId, user.profile),
    );
  }
}
