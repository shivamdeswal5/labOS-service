import { offsetOf } from './page';

describe('offsetOf', () => {
  it.each([
    [{ page: 1, limit: 25 }, 60, 0],
    [{ page: 3, limit: 25 }, 60, 50],
    [{ page: 9, limit: 25 }, 60, 50],
    [{ page: 4, limit: 25 }, 0, 0],
    [{ page: 3, limit: 25 }, 50, 25],
  ])('%o of %i rows starts at %i', (request, total, offset) => {
    expect(offsetOf(request, total)).toBe(offset);
  });
});
