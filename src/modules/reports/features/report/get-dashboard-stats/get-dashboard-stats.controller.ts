import { Controller, Get } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { GetDashboardStatsHandler } from './get-dashboard-stats.handler';
import { GetDashboardStatsQuery } from './get-dashboard-stats.query';
import { DashboardStatsDto } from './get-dashboard-stats.dto';

@Controller('reports')
export class GetDashboardStatsController {
  constructor(private readonly handler: GetDashboardStatsHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Get('dashboard-stats')
  async execute(@CurrentUser() user: AuthenticatedUser): Promise<DashboardStatsDto> {
    return this.handler.execute(new GetDashboardStatsQuery(user.labId));
  }
}
