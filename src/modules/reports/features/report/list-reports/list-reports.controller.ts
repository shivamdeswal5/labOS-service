import { Controller, Get, Query } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListReportsQuery } from './list-reports.query';
import { ListReportsHandler } from './list-reports.handler';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';

@Controller('reports')
export class ListReportsController {
  constructor(private readonly handler: ListReportsHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Get()
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: ReportStatusEnum,
    @Query('patientId') patientId?: string,
  ): Promise<Report[]> {
    return this.handler.execute(new ListReportsQuery(user.labId, status, patientId));
  }
}
