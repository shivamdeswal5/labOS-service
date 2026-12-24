import { Body, Controller, Headers, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  PROFILE_REPOSITORY_TOKEN,
  type IProfileRepository,
} from 'src/modules/labs/domain/profile/interfaces/profile.repository.interface';
import { Public } from 'src/modules/shared/decorators/public.decorator';
import { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';
import { FaultSourceEnum } from '../../domain/app-fault/enums/fault-source.enum';
import { RecordFaultHandler } from '../record-fault/record-fault.handler';
import { ReportAppFaultDto } from './report-app-fault.dto';

/** The lab app tells us here that it broke. Open to everyone: sign-in and the patient's page can break too. */
@Controller('monitoring/faults')
export class ReportAppFaultController {
  constructor(
    private readonly recordFault: RecordFaultHandler,
    private readonly supabaseService: SupabaseService,
    @Inject(PROFILE_REPOSITORY_TOKEN) private readonly profiles: IProfileRepository,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async execute(
    @Body() dto: ReportAppFaultDto,
    @Headers('user-agent') browser?: string,
    @Headers('authorization') authorization?: string,
  ): Promise<void> {
    const labId = await this.labOf(authorization);
    await this.recordFault.execute({ ...dto, source: FaultSourceEnum.LAB_APP, browser, labId });
  }

  /** Read from the sign-in, never from the message, so nobody can blame another lab. */
  private async labOf(authorization?: string): Promise<string | null> {
    if (!authorization) return null;
    const user = await this.supabaseService.getUserFromToken(authorization.replace('Bearer ', ''));
    const profile = user && (await this.profiles.findById(user.id));
    return profile?.labId ?? null;
  }
}
