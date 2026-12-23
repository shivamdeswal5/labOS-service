import { Inject, Injectable } from '@nestjs/common';
import { ListOutsourcedTestsQuery } from './list-outsourced-tests.query';
import { type OutsourcedTestListItem, toOutsourcedTestListItem } from './list-outsourced-tests.response';
import {
  IOutsourcedTestRepository,
  OUTSOURCED_TEST_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';

@Injectable()
export class ListOutsourcedTestsHandler {
  constructor(
    @Inject(OUTSOURCED_TEST_REPOSITORY_TOKEN)
    private readonly outsourcedRepository: IOutsourcedTestRepository,
  ) {}

  async execute(query: ListOutsourcedTestsQuery): Promise<OutsourcedTestListItem[]> {
    const { labId, status, reportId } = query;

    const tests = reportId
      ? await this.outsourcedRepository.findByReportId(labId, reportId)
      : await this.outsourcedRepository.findByLabId(labId, status);
    return tests.map(toOutsourcedTestListItem);
  }
}
