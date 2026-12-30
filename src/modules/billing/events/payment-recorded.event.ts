export class PaymentRecordedEvent {
  static readonly eventName = 'billing.payment_recorded';

  constructor(
    public readonly invoiceId: string,
    public readonly labId: string,
  ) {}
}
