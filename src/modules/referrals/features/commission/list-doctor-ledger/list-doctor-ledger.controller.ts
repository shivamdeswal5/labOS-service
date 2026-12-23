import { Controller, Get, Param, Query } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { ListDoctorLedgerHandler } from './list-doctor-ledger.handler';
import { ListDoctorLedgerQuery } from './list-doctor-ledger.query';
import { CommissionStatusEnum } from 'src/modules/referrals/domain/commission/enums/commission-status.enum';

@Controller('referrals/commission')
export class ListDoctorLedgerController {
  constructor(private readonly handler: ListDoctorLedgerHandler) {}

  @Roles(...LAB_OWNER)
  @Get('doctor/:doctorId')
  async list(
    @Param('doctorId') doctorId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: CommissionStatusEnum,
  ) {
    return this.handler.execute(
      new ListDoctorLedgerQuery(doctorId, user.labId, status),
    );
  }
}
