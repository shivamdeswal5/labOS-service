import { DomainForbiddenException } from 'src/modules/shared/domain/exceptions/domain-forbidden.exception';

/** Thrown when someone who may not sign reports (see Profile.canSignReports) tries to finalize or amend one. */
export class ReportSignOffNotAllowedException extends DomainForbiddenException {
  constructor() {
    super(
      'Only a pathologist or the lab owner with a medical council registration number on their profile can sign reports. ' +
        'Lab owner: add your registration number in Settings → Signatures. Otherwise, ask a registered pathologist to sign.',
    );
  }
}
