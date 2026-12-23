import { DomainException } from 'src/modules/shared/domain/exceptions/domain.exception';

export class PaymentSimulatorDisabledException extends DomainException {
  readonly statusCode = 403;

  constructor() {
    super('Payment simulation is not available in this environment');
  }
}

export class NonSimulatedOrderException extends DomainException {
  readonly statusCode = 403;

  constructor(orderId: string) {
    super(`Order '${orderId}' is a real gateway order and cannot be captured by the simulator`);
  }
}

export class PaymentGatewayNotConfiguredException extends DomainException {
  readonly statusCode = 503;

  constructor() {
    super('Online payment is not configured. Please pay by bank transfer (UTR) or contact support.');
  }
}

export class PlanNotFoundException extends DomainException {
  readonly statusCode = 404;

  constructor(identifier: string) {
    super(`Subscription plan '${identifier}' was not found or is currently inactive`);
  }
}

export class SubscriptionNotFoundException extends DomainException {
  readonly statusCode = 404;

  constructor(labId: string) {
    super(`Active subscription was not found for laboratory '${labId}'`);
  }
}

export class InvalidWebhookSignatureException extends DomainException {
  readonly statusCode = 401;

  constructor() {
    super('Cryptographic webhook signature verification failed');
  }
}

export class DuplicateUtrException extends DomainException {
  readonly statusCode = 409;

  constructor(utrNumber: string) {
    super(`Bank UTR reference '${utrNumber}' has already been credited to another payment.`);
  }
}

