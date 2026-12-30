import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaymentRecordedEvent } from 'src/modules/billing/events/payment-recorded.event';
import { RecordPaymentCommand } from './record-payment.command';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import {
  IInvoiceRepository,
  INVOICE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';

@Injectable()
export class RecordPaymentHandler {
  constructor(
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute({ invoiceId, labId, takenBy, dto }: RecordPaymentCommand): Promise<Invoice> {
    const { amount, paymentMethod, notes } = dto;
    const invoice = await this.invoiceRepository.takePayment(invoiceId, labId, { amount, paymentMethod, note: notes, takenBy, paidAt: new Date() });
    if (!invoice) {
      throw new EntityNotFoundException('Invoice', invoiceId);
    }
    this.eventEmitter.emit(PaymentRecordedEvent.eventName, new PaymentRecordedEvent(invoiceId, labId));
    return invoice;
  }
}
