import { Inject, Injectable } from '@nestjs/common';
import {
  IInvoiceRepository,
  INVOICE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { ListPaymentsQuery } from './list-payments.query';
import { type ListPaymentsResponse, toPaymentListItem } from './list-payments.response';

@Injectable()
export class ListPaymentsHandler {
  constructor(
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
  ) {}

  async execute({ labId, dto }: ListPaymentsQuery): Promise<ListPaymentsResponse> {
    const { data, total } = await this.invoiceRepository.findPayments(labId, dto, dto);
    return { data: data.map(toPaymentListItem), total };
  }
}
