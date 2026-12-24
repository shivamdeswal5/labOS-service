import { cleanFault } from './clean-fault';
import { FaultSourceEnum } from './enums/fault-source.enum';

const clean = (changes: Partial<Parameters<typeof cleanFault>[0]>) =>
  cleanFault({ source: FaultSourceEnum.LAB_APP, message: 'x', path: '/', ...changes });

describe('cleanFault', () => {
  it.each([
    [`invalid input syntax for type uuid: "Asha Verma"`, 'invalid input syntax for type uuid: "…"'],
    [`Unexpected token 'A', "Asha Verma"... is not valid JSON`, 'Unexpected token "…", "…"... is not valid JSON'],
    ['no answer from +91 98765 43210', 'no answer from #'],
    ['mail to asha@example.test failed', 'mail to … failed'],
    ['first line\nAsha Verma', 'first line'],
  ])('removes what a person may have typed: %s', (message, expected) => {
    expect(clean({ message }).message).toBe(expected);
  });

  it.each([
    `Cannot read properties of undefined (reading 'panel')`,
    'duplicate key value violates unique constraint "UQ_reports_number"',
  ])('keeps names from the code: %s', (message) => {
    expect(clean({ message }).message).toBe(message);
  });

  it('keeps only code places in the stack, in Chrome and in Firefox or Safari', () => {
    const stack = 'Error: Asha Verma\n  is 45 years old\n    at save (https://app.test/a.js?v=Asha:10:5)\nsave@https://app.test/a.js:10:5';
    expect(clean({ stack }).stack).toBe('at save (https://app.test/a.js:10:5)\nsave@https://app.test/a.js:10:5');
  });

  it.each([
    ['/patients?search=Asha', '/patients'],
    ['/reports/f14faf1a-0151-4183-b3ab-012366668d28/entry', '/reports/:id/entry'],
    ['/api/v1/reports/Asha%20Verma', '/api/v1/reports/:id'],
    ['/v/9dd27607bd6bd4856aab57bcb5612d22', '/v/:id'],
  ])('removes searches, ids and patient links from %s', (path, expected) => {
    expect(clean({ path }).path).toBe(expected);
  });

  it('gives the same fault the same fingerprint for every lab and person', () => {
    const first = clean({ message: 'bad value "Asha"', labId: 'lab-1' });
    expect(clean({ message: 'bad value "Imran"', labId: 'lab-2' }).fingerprint).toBe(first.fingerprint);
    expect(clean({ message: 'something else' }).fingerprint).not.toBe(first.fingerprint);
  });
});
