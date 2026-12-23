import { describe, it, expect } from 'vitest';
import { isPaymentSimulatorEnabled, isSimulatedOrderId } from './payment-simulator.policy';

describe('payment simulator policy', () => {
  it.each(['development', 'test'])('is enabled for NODE_ENV=%s', (env) => {
    expect(isPaymentSimulatorEnabled(env)).toBe(true);
  });

  it.each([['production'], ['staging'], [''], [undefined]])(
    'fails closed for NODE_ENV=%s',
    (env) => {
      expect(isPaymentSimulatorEnabled(env)).toBe(false);
    },
  );

  it('recognises only simulated order ids', () => {
    expect(isSimulatedOrderId('order_sim_1700000000_ab12c')).toBe(true);
    expect(isSimulatedOrderId('order_NXk2realRazorpay')).toBe(false);
    expect(isSimulatedOrderId('manual_ord_1700000000_ab12c')).toBe(false);
  });
});
