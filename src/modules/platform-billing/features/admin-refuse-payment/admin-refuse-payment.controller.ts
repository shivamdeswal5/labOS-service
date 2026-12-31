import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { SuperAdminGuard, type AdminRequest } from 'src/modules/shared/guards/super-admin.guard';
import { AdminRefusePaymentCommand } from './admin-refuse-payment.command';
import { AdminRefusePaymentDto } from './admin-refuse-payment.dto';
import { AdminRefusePaymentHandler } from './admin-refuse-payment.handler';

@Controller('billing/admin/payments')
@UseGuards(SuperAdminGuard)
export class AdminRefusePaymentController {
  constructor(private readonly handler: AdminRefusePaymentHandler) {}

  @Post(':id/refuse')
  @HttpCode(HttpStatus.NO_CONTENT)
  async execute(
    @Param('id', ParseUUIDPipe) paymentId: string,
    @Body() { reason }: AdminRefusePaymentDto,
    @Req() { user }: AdminRequest,
  ): Promise<void> {
    await this.handler.execute(new AdminRefusePaymentCommand(paymentId, reason, user.email));
  }
}
