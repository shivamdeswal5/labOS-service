import { Controller, Put, Param, Body } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { EnterResultsDto } from './enter-results.dto';
import { EnterResultsCommand } from './enter-results.command';
import { EnterResultsHandler } from './enter-results.handler';
import { Report } from 'src/modules/reports/domain/report/report.entity';

@Controller('reports')
export class EnterResultsController {
  constructor(private readonly handler: EnterResultsHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Put(':id/results')
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') reportId: string,
    @Body() dto: EnterResultsDto,
  ): Promise<Report> {
    return this.handler.execute(new EnterResultsCommand(reportId, user.labId, dto));
  }
}
