import { DomainForbiddenException } from 'src/modules/shared/domain/exceptions/domain-forbidden.exception';

/** Thrown when a patient opens a report that nobody has signed: unsigned results must never reach a patient. */
export class ReportNotSignedYetException extends DomainForbiddenException {
  constructor() {
    super('This report is not ready yet. The laboratory will share it once it has been signed.');
  }
}
