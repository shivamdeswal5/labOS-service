import { DomainException } from 'src/modules/shared/domain/exceptions/domain.exception';

export class MoreThanPaidException extends DomainException {
  readonly statusCode = 409;

  constructor(paidAmount: number) {
    super(paidAmount === 0 ? 'Nothing is paid on this bill, so nothing can be given back' : `Only ₹${paidAmount} was paid on this bill`);
  }
}
