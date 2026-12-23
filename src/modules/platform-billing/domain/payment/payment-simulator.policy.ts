/**
 * The payment simulator lets developers finish a checkout without a real payment gateway.
 *
 * It must fail closed. It is enabled only when NODE_ENV is explicitly one of the
 * environments below. An unset NODE_ENV (for example, a container started without it)
 * counts as production, because the cost of a wrong "yes" is a free paid subscription.
 */
const SIMULATOR_ENVIRONMENTS: ReadonlySet<string> = new Set(['development', 'test']);

export const SIMULATED_ORDER_PREFIX = 'order_sim_';

export function isPaymentSimulatorEnabled(nodeEnv: string | undefined): boolean {
  return nodeEnv !== undefined && SIMULATOR_ENVIRONMENTS.has(nodeEnv);
}

export function isSimulatedOrderId(orderId: string): boolean {
  return orderId.startsWith(SIMULATED_ORDER_PREFIX);
}
