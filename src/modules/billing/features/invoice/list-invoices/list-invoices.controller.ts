import { Controller, Get, Query } from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListInvoicesHandler } from './list-invoices.handler';
import { ListInvoicesQuery } from './list-invoices.query';
import { PaymentStatusEnum } from 'src/modules/billing/domain/invoice/enums/payment-status.enum';

@Controller('invoices')
export class ListInvoicesController {
  constructor(private readonly handler: ListInvoicesHandler) { }

  @Roles(...FRONT_DESK_STAFF)
  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: PaymentStatusEnum,
    @Query('patientId') patientId?: string,
    @Query('reportId') reportId?: string,
  ) {
    return this.handler.execute(
      new ListInvoicesQuery(user.labId, status, patientId, reportId),
    );
  }
}
