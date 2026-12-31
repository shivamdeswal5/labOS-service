export class AdminRefusePaymentCommand {
  constructor(
    public readonly paymentId: string,
    public readonly reason: string,
    public readonly adminEmail: string,
  ) {}
}
