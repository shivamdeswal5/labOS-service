import { Inject, Injectable } from '@nestjs/common';
import { ListOutsourcedTestsQuery } from './list-outsourced-tests.query';
import { type ListOutsourcedTestsResponse, toOutsourcedTestListItem } from './list-outsourced-tests.response';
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

  async execute({ labId, dto }: ListOutsourcedTestsQuery): Promise<ListOutsourcedTestsResponse> {
    const [{ data, total }, totals] = await Promise.all([
      this.outsourcedRepository.findPage(labId, dto, dto),
      this.outsourcedRepository.getTotals(labId),
    ]);
    return { data: data.map(toOutsourcedTestListItem), total, ...totals };
  }
}
