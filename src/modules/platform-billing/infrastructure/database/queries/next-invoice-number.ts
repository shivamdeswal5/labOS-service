import { EntityManager } from 'typeorm';

/** Invoice numbers come from one counter in the database, so two invoices never share a number. */
export async function nextInvoiceNumber(manager: EntityManager, now: Date): Promise<string> {
  const [{ seq }] = await manager.query<{ seq: string }[]>("SELECT nextval('subscription_invoice_seq') AS seq");
  return `PATHIQ-INV-${now.getFullYear()}-${seq.padStart(6, '0')}`;
}
