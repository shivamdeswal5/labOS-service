/** Private bucket: invoices are opened only through short-lived links the backend hands to the lab's owner. */
export const SUBSCRIPTION_INVOICE_BUCKET = 'subscription-invoices';

export const INVOICE_LINK_LIFETIME_SECONDS = 60 * 60;

export const subscriptionInvoicePath = (labId: string, invoiceNumber: string): string =>
  `${labId}/${invoiceNumber}.pdf`;
