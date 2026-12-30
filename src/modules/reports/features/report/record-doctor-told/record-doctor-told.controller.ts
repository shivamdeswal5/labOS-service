import { Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { RecordDoctorToldCommand } from './record-doctor-told.command';
import { RecordDoctorToldHandler } from './record-doctor-told.handler';
import type { RecordDoctorToldResponse } from './record-doctor-told.response';

@Controller('reports')
export class RecordDoctorToldController {
  constructor(private readonly handler: RecordDoctorToldHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Post(':id/doctor-told')
  async execute(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) reportId: string): Promise<RecordDoctorToldResponse> {
    return this.handler.execute(new RecordDoctorToldCommand(reportId, user.labId, user.profile));
  }
}
