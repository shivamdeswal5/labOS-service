import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { OutsourcedTest } from '../outsourced-test.entity';
import { OutsourcedTestStatusEnum } from '../enums/outsourced-test-status.enum';

export const OUTSOURCED_TEST_REPOSITORY_TOKEN = Symbol('IOutsourcedTestRepository');

export interface FindOutsourcedTestsFilter {
  /** Test, reference lab, tracking number, patient or report number. */
  search?: string;
  status?: OutsourcedTestStatusEnum;
}

export interface OutsourcedTestTotals {
  countByStatus: Record<OutsourcedTestStatusEnum, number>;
  /** Without cancelled ones. */
  totalCost: number;
}

export interface IOutsourcedTestRepository {
  findById(id: string, labId: string): Promise<OutsourcedTest | null>;
  findPrintable(labId: string, reportId: string): Promise<OutsourcedTest[]>;
  /** With the report and its patient, newest first. */
  findPage(labId: string, filter: FindOutsourcedTestsFilter, page: PageRequest): Promise<Page<OutsourcedTest>>;
  /** Of the whole lab. */
  getTotals(labId: string): Promise<OutsourcedTestTotals>;
  save(test: OutsourcedTest): Promise<OutsourcedTest>;
  create(data: Partial<OutsourcedTest>): Promise<OutsourcedTest>;
  softDelete(id: string, labId: string): Promise<boolean>;
}
