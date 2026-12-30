import { CollectionRequest } from './collection-request.entity';
import { CollectionStatusEnum } from './enums/collection-status.enum';

describe('A home visit', () => {
  const now = new Date('2026-12-24T03:00:00Z');
  const visit = (changes: Partial<CollectionRequest> = {}) =>
    Object.assign(new CollectionRequest(), { id: 'visit-1', status: CollectionStatusEnum.REQUESTED, isFastingRequired: false, samples: [], reportId: null }, changes);
  const onTheWay = (changes: Partial<CollectionRequest> = {}) => visit({ status: CollectionStatusEnum.IN_TRANSIT, ...changes });
  const tubes = [{ specimen: 'EDTA (purple top)', barcode: ' LB-1 ' }, { specimen: 'Serum (yellow top)', barcode: 'LB-2' }];

  it('goes from booking to report, one step after the other', () => {
    const booked = visit();
    expect(() => booked.leaveLab(now)).toThrow('First choose who goes');
    booked.assignTo({ id: 'staff-1', name: 'Ramesh' }, now);
    booked.leaveLab(now);
    booked.takeSamples({ samples: tubes, advanceAmount: 100 }, now);
    expect(booked.samples.map(({ barcode }) => barcode)).toEqual(['LB-1', 'LB-2']);
    expect(() => booked.register('report-1')).toThrow('not at the lab yet');
    Object.assign(booked.samples[0], { id: 'a' });
    Object.assign(booked.samples[1], { id: 'b' });
    booked.arriveAtLab(['b'], now);
    expect(booked.samples.map(({ isMissing }) => isMissing)).toEqual([false, true]);
    booked.register('report-1');
    expect(() => booked.register('report-2')).toThrow('already registered');
    expect(booked).toMatchObject({ status: 'DELIVERED_TO_LAB', advanceAmount: 100, reportId: 'report-1' });
  });

  it('needs a different label on every tube, and an answer about food when fasting matters', () => {
    expect(() => onTheWay().takeSamples({ samples: [] }, now)).toThrow('Every tube needs a label number');
    expect(() => onTheWay().takeSamples({ samples: [{ specimen: 'EDTA', barcode: ' ' }] }, now)).toThrow('Every tube needs a label number');
    expect(() => onTheWay().takeSamples({ samples: [tubes[0], { ...tubes[1], barcode: 'LB-1' }] }, now)).toThrow('same label number');
    expect(() => onTheWay({ isFastingRequired: true }).takeSamples({ samples: tubes }, now)).toThrow('last ate');
    const fed = onTheWay({ isFastingRequired: true });
    fed.takeSamples({ samples: tubes, isFastingConfirmed: false }, now);
    expect(fed.isFastingConfirmed).toBe(false);
  });

  it('starts again at the lab when someone else is sent', () => {
    const sent = onTheWay({ leftAt: now });
    sent.assignTo({ id: 'staff-2', name: 'Asha' }, now);
    expect(sent).toMatchObject({ status: 'ASSIGNED', leftAt: null, assignedPhlebotomistName: 'Asha' });
  });

  it('can be cancelled until the samples are taken, and then not be changed', () => {
    const cancelled = onTheWay();
    cancelled.cancel('Nobody at home', now);
    expect(() => cancelled.assignTo({ id: 'staff-1', name: 'Ramesh' }, now)).toThrow('This visit is cancelled');
    expect(() => visit({ status: CollectionStatusEnum.SAMPLE_COLLECTED }).cancel('Late', now)).toThrow('after the samples are taken');
  });
});
