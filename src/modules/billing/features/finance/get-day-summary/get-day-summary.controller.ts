import { Controller, Get } from '@nestjs/common';
import { type DaySummary, DaySummaryQuery } from 'src/modules/billing/infrastructure/database/queries/day-summary.query';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';

/** Only reads, so there is no handler in between. For the owner alone: it shows the lab's money. */
@Controller('billing/day-summary')
export class GetDaySummaryController {
  constructor(private readonly daySummary: DaySummaryQuery) {}

  @Roles(...LAB_OWNER)
  @Get()
  async getDaySummary(@CurrentUser() user: AuthenticatedUser): Promise<DaySummary> {
    return this.daySummary.find(user.labId, new Date());
  }
}
