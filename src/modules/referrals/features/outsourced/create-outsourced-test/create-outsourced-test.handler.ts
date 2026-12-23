import { Inject, Injectable } from '@nestjs/common';
import { CreateOutsourcedTestCommand } from './create-outsourced-test.command';
import { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import {
  IOutsourcedTestRepository,
  OUTSOURCED_TEST_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import { OutsourcedTestStatusEnum } from 'src/modules/referrals/domain/outsourced/enums/outsourced-test-status.enum';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';

@Injectable()
export class CreateOutsourcedTestHandler {
  constructor(
    @Inject(OUTSOURCED_TEST_REPOSITORY_TOKEN)
    private readonly outsourcedRepository: IOutsourcedTestRepository,
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
  ) {}

  async execute(command: CreateOutsourcedTestCommand): Promise<OutsourcedTest> {
    const { labId, dto } = command;

    if (!(await this.reportRepository.findById(dto.reportId, labId))) {
      throw new EntityNotFoundException('Report', dto.reportId);
    }

    return this.outsourcedRepository.create({
      labId,
      reportId: dto.reportId,
      testName: dto.testName,
      referenceLabName: dto.referenceLabName,
      status: OutsourcedTestStatusEnum.PENDING,
      cost: dto.cost ?? null,
      notes: dto.notes ?? null,
      courierName: dto.courierName ?? null,
      courierTrackingNumber: dto.courierTrackingNumber ?? null,
    });
  }
}
