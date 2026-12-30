import { DomainException } from 'src/modules/shared/domain/exceptions/domain.exception';

/** Also what a second tap or a second counter gets, when the bill was already paid a moment ago. */
export class MoreThanDueException extends DomainException {
  readonly statusCode = 409;

  constructor(amountDue: number) {
    super(amountDue === 0 ? 'This bill is already paid' : `Only ₹${amountDue} is left to pay on this bill`);
  }
}
