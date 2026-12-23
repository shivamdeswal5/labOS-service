import { DomainException } from './domain.exception';

/** An optional external service (AI, messaging, ...) is not configured or did not answer usefully. */
export class ExternalServiceUnavailableException extends DomainException {
  readonly statusCode = 503;

  constructor(serviceName: string) {
    super(`${serviceName} is currently unavailable. Please try again later.`);
  }
}
