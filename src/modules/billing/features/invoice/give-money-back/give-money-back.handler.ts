import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import {
  IInvoiceRepository,
  INVOICE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { PaymentRecordedEvent } from 'src/modules/billing/events/payment-recorded.event';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { GiveMoneyBackCommand } from './give-money-back.command';

@Injectable()
export class GiveMoneyBackHandler {
  constructor(
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute({ invoiceId, labId, givenBy, dto }: GiveMoneyBackCommand): Promise<Invoice> {
    const { amount, paymentMethod, reason } = dto;
    const invoice = await this.invoiceRepository.giveMoneyBack(invoiceId, labId, { amount, paymentMethod, note: reason, takenBy: givenBy, paidAt: new Date() });
    if (!invoice) {
      throw new EntityNotFoundException('Invoice', invoiceId);
    }
    this.eventEmitter.emit(PaymentRecordedEvent.eventName, new PaymentRecordedEvent(invoiceId, labId));
    return invoice;
  }
}
