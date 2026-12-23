import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import { IOutsourcedTestRepository } from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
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

  async findByReportId(labId: string, reportId: string): Promise<OutsourcedTest[]> {
    return this.testRepo.find({
      where: { labId, reportId },
      relations: { report: { patient: true } },
      loadEagerRelations: false,
      order: { createdAt: 'DESC' },
    });
  }

  /** The send-outs to print on a report. Cancelled ones are left out. */
  async findPrintable(labId: string, reportId: string): Promise<OutsourcedTest[]> {
    return this.testRepo.find({
      where: { labId, reportId, status: Not(OutsourcedTestStatusEnum.CANCELLED) },
      order: { createdAt: 'ASC' },
    });
  }

  async findByLabId(
    labId: string,
    status?: OutsourcedTestStatusEnum,
  ): Promise<OutsourcedTest[]> {
    const query = this.testRepo
      .createQueryBuilder('test')
      .leftJoinAndSelect('test.report', 'report')
      .leftJoinAndSelect('report.patient', 'patient')
      .where('test.lab_id = :labId', { labId })
      .andWhere('test.deleted_at IS NULL');

    if (status !== undefined) {
      // CRITICAL: TypeORM QueryBuilder does NOT run ValueTransformer on parameter values.
      // Must manually convert the string enum to the stored smallint integer.
      const statusInt = OutsourcedTestStatusEnumMapper[status];
      query.andWhere('test.status = :status', { status: statusInt });
    }

    return query
      .orderBy('test.created_at', 'DESC')
      .getMany();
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
