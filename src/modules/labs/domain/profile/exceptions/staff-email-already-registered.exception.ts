import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';

/** The email already has a Pathiq sign-in, so a new staff account cannot be created for it. */
export class StaffEmailAlreadyRegisteredException extends EntityConflictException {
  constructor(isAlreadyInYourTeam = false) {
    super(
      isAlreadyInYourTeam
        ? 'This person is already in your team. To send them a new sign-in link, use "New invite link" in the team list.'
        : 'This email already has a Pathiq account. Adding an existing account to your lab is not supported yet; ' +
            'use a different email address.',
    );
  }
}
