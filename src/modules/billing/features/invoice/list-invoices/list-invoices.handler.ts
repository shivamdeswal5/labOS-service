import { Inject, Injectable } from '@nestjs/common';
import { ListInvoicesQuery } from './list-invoices.query';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import {
  IInvoiceRepository,
  INVOICE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import type { Page } from 'src/modules/shared/domain/common/page';

@Injectable()
export class ListInvoicesHandler {
  constructor(
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
  ) { }

  async execute({ labId, dto }: ListInvoicesQuery): Promise<Page<Invoice>> {
    return this.invoiceRepository.findPage(labId, dto, dto);
  }
}
