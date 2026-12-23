import { Inject, Injectable } from '@nestjs/common';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { RenewShareLinkCommand } from './renew-share-link.command';
import type { RenewShareLinkResponse } from './renew-share-link.response';

@Injectable()
export class RenewShareLinkHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
  ) {}

  async execute({ reportId, labId }: RenewShareLinkCommand): Promise<RenewShareLinkResponse> {
    const report = await this.reportRepository.findById(reportId, labId);
    if (!report) {
      throw new EntityNotFoundException('Report', reportId);
    }

    const shareExpiresAt = report.renewShareLink(new Date());
    await this.reportRepository.save(report);

    return { shareExpiresAt };
  }
}
