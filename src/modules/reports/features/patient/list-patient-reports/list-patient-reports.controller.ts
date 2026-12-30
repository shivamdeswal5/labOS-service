import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { PageQueryDto } from 'src/modules/shared/http/page-query.dto';
import { ListPatientReportsHandler } from './list-patient-reports.handler';
import { ListPatientReportsQuery } from './list-patient-reports.query';

@Controller('patients')
export class ListPatientReportsController {
  constructor(private readonly handler: ListPatientReportsHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Get(':id/reports')
  async execute(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) patientId: string, @Query() page: PageQueryDto) {
    return this.handler.execute(new ListPatientReportsQuery(user.labId, patientId, page));
  }
}
