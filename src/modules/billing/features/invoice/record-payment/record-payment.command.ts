import { RecordPaymentDto } from './record-payment.dto';

export class RecordPaymentCommand {
  constructor(
    public readonly invoiceId: string,
    public readonly labId: string,
    /** Profile of the person taking the money. */
    public readonly takenBy: string,
    public readonly dto: RecordPaymentDto,
  ) {}
}
