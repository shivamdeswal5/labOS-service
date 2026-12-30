import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import type {
  FindOutsourcedTestsFilter,
  IOutsourcedTestRepository,
  OutsourcedTestTotals,
} from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { containing, fetchPage } from 'src/modules/shared/infrastructure/database/queries/list-queries';
import {
  OutsourcedTestStatusEnum,
  OutsourcedTestStatusEnumMapper,
} from 'src/modules/referrals/domain/outsourced/enums/outsourced-test-status.enum';

@Injectable()
export class OutsourcedTestRepository implements IOutsourcedTestRepository {
  constructor(
    @InjectRepository(OutsourcedTest)
    private readonly testRepo: Repository<OutsourcedTest>,
  ) { }

  async findById(id: string, labId: string): Promise<OutsourcedTest | null> {
    return this.testRepo.findOne({
      where: { id, labId },
    });
  }

  /** The send-outs to print on a report. Cancelled ones are left out. */
  async findPrintable(labId: string, reportId: string): Promise<OutsourcedTest[]> {
    return this.testRepo.find({
      where: { labId, reportId, status: Not(OutsourcedTestStatusEnum.CANCELLED) },
      order: { createdAt: 'ASC' },
    });
  }

  async findPage(labId: string, { search, status }: FindOutsourcedTestsFilter, page: PageRequest): Promise<Page<OutsourcedTest>> {
    const query = this.testRepo
      .createQueryBuilder('test')
      .innerJoin('test.report', 'report')
      // Only what names the patient: the rest of a report is large.
      .addSelect(['report.id', 'report.reportNumber', 'report.signedPatient', 'report.sampleCollectedAt', 'report.createdAt'])
      .innerJoinAndSelect('report.patient', 'patient')
      .leftJoinAndSelect('test.receiver', 'receiver')
      .where('test.lab_id = :labId', { labId })
      // What still needs work first: not sent, then waiting.
      .orderBy('test.status', 'ASC')
      .addOrderBy('test.createdAt', 'DESC')
      .addOrderBy('test.id');

    if (status) query.andWhere('test.status = :status', { status: OutsourcedTestStatusEnumMapper[status] });
    if (search) {
      query.andWhere(
        `(test.test_name ILIKE :search OR test.reference_lab_name ILIKE :search OR test.courier_tracking_number ILIKE :search
          OR report.report_number ILIKE :search OR patient.name ILIKE :search OR patient.phone ILIKE :search)`,
        { search: containing(search) },
      );
    }
    return fetchPage(query, page);
  }

  async getTotals(labId: string): Promise<OutsourcedTestTotals> {
    const rows = await this.testRepo
      .createQueryBuilder('test')
      .select('test.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(test.cost), 0)', 'cost')
      .where('test.lab_id = :labId', { labId })
      .groupBy('test.status')
      .getRawMany<{ status: number; count: string; cost: string }>();

    const statuses = Object.values(OutsourcedTestStatusEnum);
    const rowOf = (status: OutsourcedTestStatusEnum) => rows.find((row) => row.status === OutsourcedTestStatusEnumMapper[status]);
    return {
      countByStatus: Object.fromEntries(statuses.map((status) => [status, Number(rowOf(status)?.count ?? 0)])) as Record<OutsourcedTestStatusEnum, number>,
      totalCost: statuses
        .filter((status) => status !== OutsourcedTestStatusEnum.CANCELLED)
        .reduce((sum, status) => sum + Number(rowOf(status)?.cost ?? 0), 0),
    };
  }

  async save(test: OutsourcedTest): Promise<OutsourcedTest> {
    return this.testRepo.save(test);
  }

  async create(data: Partial<OutsourcedTest>): Promise<OutsourcedTest> {
    const test = this.testRepo.create(data);
    return this.testRepo.save(test);
  }

  async softDelete(id: string, labId: string): Promise<boolean> {
    const result = await this.testRepo.softDelete({ id, labId });
    return (result.affected ?? 0) > 0;
  }
}
