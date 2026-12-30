import { CashCount } from './cash-count.entity';
import { drawerOf, openingAmountFrom } from './cash-drawer';

describe('the cash drawer', () => {
  it('should hold the morning cash, plus what came in, minus what was spent', () => {
    expect(drawerOf(1000, { received: 450.1, spent: 120.2 }).expectedAmount).toBe(1329.9);
  });

  const counted = (countedAt: string) =>
    Object.assign(new CashCount(), { countedAt: new Date(countedAt), openingAmount: '1000.00', countedAmount: '1330.00' });
  const now = new Date('2026-12-24T06:00:00Z');

  it.each([
    ['nothing was ever counted', null, 0],
    ['it was counted earlier today', counted('2026-12-24T04:00:00Z'), 1000],
    ['it was counted yesterday evening', counted('2026-12-23T15:00:00Z'), 1330],
    ['it was counted at 12:30 am today in India', counted('2026-12-23T19:00:00Z'), 1000],
  ])('starts the day right when %s', (_, lastCount, opening) => expect(openingAmountFrom(lastCount, now)).toBe(opening));
});
