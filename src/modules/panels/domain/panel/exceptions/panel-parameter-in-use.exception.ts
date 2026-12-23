import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';

/** Thrown when a parameter that already has patient results is removed from a panel. */
export class PanelParameterInUseException extends EntityConflictException {
  constructor(parameterName: string) {
    super(`"${parameterName}" already has patient results, so it cannot be removed. You can rename it or change its range.`);
  }
}
