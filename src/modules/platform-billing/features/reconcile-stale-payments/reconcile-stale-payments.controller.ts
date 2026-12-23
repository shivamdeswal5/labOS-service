import { Controller, Post, UseGuards } from '@nestjs/common';
import { SuperAdminGuard } from 'src/modules/shared/guards/super-admin.guard';
import { ReconcileStalePaymentsHandler } from './reconcile-stale-payments.handler';
import { ReconcileStalePaymentsCommand } from './reconcile-stale-payments.command';

@UseGuards(SuperAdminGuard)
@Controller('billing')
export class ReconcileStalePaymentsController {
  constructor(private readonly handler: ReconcileStalePaymentsHandler) {}

  @Post('reconcile')
  async triggerReconciliation() {
    return this.handler.execute(new ReconcileStalePaymentsCommand());
  }
}
