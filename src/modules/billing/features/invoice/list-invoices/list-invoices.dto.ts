import { IsEnum, IsOptional } from 'class-validator';
import { InvoicePaymentFilterEnum } from 'src/modules/billing/domain/invoice/enums/invoice-payment-filter.enum';
import { PaymentMethodEnum } from 'src/modules/billing/domain/invoice/enums/payment-method.enum';
import { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';

export class ListInvoicesDto extends SearchPageQueryDto {
  @IsOptional()
  @IsEnum(InvoicePaymentFilterEnum)
  status?: InvoicePaymentFilterEnum;

  @IsOptional()
  @IsEnum(PaymentMethodEnum)
  method?: PaymentMethodEnum;
}
