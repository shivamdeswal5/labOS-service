import { Controller, Get, Param } from '@nestjs/common';
import { FRONT_DESK_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { GetInvoiceHandler } from './get-invoice.handler';
import { GetInvoiceQuery } from './get-invoice.query';

@Controller('invoices')
export class GetInvoiceController {
  constructor(private readonly handler: GetInvoiceHandler) { }

  @Roles(...FRONT_DESK_STAFF)
  @Get(':id')
  async get(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.handler.execute(new GetInvoiceQuery(id, user.labId));
  }
}
