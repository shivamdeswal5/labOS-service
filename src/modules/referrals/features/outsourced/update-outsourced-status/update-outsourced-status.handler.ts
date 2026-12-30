import { Inject, Injectable } from '@nestjs/common';
import { UpdateOutsourcedStatusCommand } from './update-outsourced-status.command';
import { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import {
  IOutsourcedTestRepository,
  OUTSOURCED_TEST_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { OutsourcedTestStatusEnum } from 'src/modules/referrals/domain/outsourced/enums/outsourced-test-status.enum';

@Injectable()
export class UpdateOutsourcedStatusHandler {
  constructor(
    @Inject(OUTSOURCED_TEST_REPOSITORY_TOKEN)
    private readonly outsourcedRepository: IOutsourcedTestRepository,
  ) {}

  async execute(command: UpdateOutsourcedStatusCommand): Promise<OutsourcedTest> {
    const { testId, labId, savedBy, dto } = command;

    const test = await this.outsourcedRepository.findById(testId, labId);
    if (!test) {
      throw new EntityNotFoundException('OutsourcedTest', testId);
    }

    if (dto.status === OutsourcedTestStatusEnum.RECEIVED && !(dto.resultSummary ?? test.resultSummary)?.trim()) {
      throw new DomainValidationException('Enter the referral laboratory\'s result before marking it received');
    }

    if (dto.status === OutsourcedTestStatusEnum.RECEIVED && !dto.isNameChecked) {
      throw new DomainValidationException('Check the patient\'s name on their report before saving the result');
    }

    test.status = dto.status;
    if (dto.referenceLabName !== undefined) test.referenceLabName = dto.referenceLabName.trim();
    if (dto.courierName !== undefined) test.courierName = dto.courierName.trim() || null;
    if (dto.courierTrackingNumber !== undefined) test.courierTrackingNumber = dto.courierTrackingNumber.trim() || null;
    if (dto.resultSummary !== undefined) test.resultSummary = dto.resultSummary.trim();
    if (dto.referenceLabReportId !== undefined) test.referenceLabReportId = dto.referenceLabReportId.trim() || null;
    if (dto.cost !== undefined) test.cost = dto.cost;
    if (dto.notes !== undefined) test.notes = dto.notes;

    if (dto.status === OutsourcedTestStatusEnum.SENT && !test.sentAt) {
      test.sentAt = new Date();
    } else if (dto.status === OutsourcedTestStatusEnum.RECEIVED) {
      test.receivedAt ??= new Date();
      test.receivedBy = savedBy;
    }

    return this.outsourcedRepository.save(test);
  }
}
