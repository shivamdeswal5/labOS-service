import { DomainForbiddenException } from 'src/modules/shared/domain/exceptions/domain-forbidden.exception';

/** Thrown when a patient opens a share link after its expiry date. */
export class ReportShareLinkExpiredException extends DomainForbiddenException {
  constructor() {
    super('This report link has expired. Please ask the laboratory for a new one.');
  }
}
