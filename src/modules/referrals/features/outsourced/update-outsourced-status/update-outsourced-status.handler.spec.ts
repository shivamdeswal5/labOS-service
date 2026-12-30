import { OutsourcedTestStatusEnum } from 'src/modules/referrals/domain/outsourced/enums/outsourced-test-status.enum';
import type { IOutsourcedTestRepository } from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import { UpdateOutsourcedStatusCommand } from './update-outsourced-status.command';
import type { UpdateOutsourcedStatusDto } from './update-outsourced-status.dto';
import { UpdateOutsourcedStatusHandler } from './update-outsourced-status.handler';

describe('UpdateOutsourcedStatusHandler', () => {
  const save = (dto: UpdateOutsourcedStatusDto) => {
    const test = Object.assign(new OutsourcedTest(), { id: 't-1', status: OutsourcedTestStatusEnum.SENT, resultSummary: null, receivedAt: null });
    const repository = { findById: async () => test, save: async (saved: OutsourcedTest) => saved } as unknown as IOutsourcedTestRepository;
    return new UpdateOutsourcedStatusHandler(repository).execute(new UpdateOutsourcedStatusCommand('t-1', 'lab-1', 'person-1', dto));
  };
  const received = { status: OutsourcedTestStatusEnum.RECEIVED, resultSummary: '24 ng/mL' };

  it('should refuse a result when the name was not checked', async () => {
    await expect(save(received)).rejects.toThrow('Check the patient');
  });

  it('should keep who typed the result in', async () => {
    expect(await save({ ...received, isNameChecked: true })).toMatchObject({ receivedBy: 'person-1', receivedAt: expect.any(Date), resultSummary: '24 ng/mL' });
  });
});
