import { Inject, Injectable, Logger } from '@nestjs/common';
import { cleanFault, type RawFault } from '../../domain/app-fault/clean-fault';
import {
  APP_FAULT_REPOSITORY_TOKEN,
  type IAppFaultRepository,
} from '../../domain/app-fault/interfaces/app-fault.repository.interface';
import { FaultAlertService } from '../../infrastructure/alerts/fault-alert.service';

/** Keeps a fault without patient details, and tells us the first time it happens. */
@Injectable()
export class RecordFaultHandler {
  private readonly logger = new Logger(RecordFaultHandler.name);

  constructor(
    @Inject(APP_FAULT_REPOSITORY_TOKEN) private readonly faults: IAppFaultRepository,
    private readonly alerts: FaultAlertService,
  ) {}

  /** Never fails: a problem here must not hide the fault itself or break the answer to the lab. */
  async execute(raw: RawFault): Promise<void> {
    try {
      const fault = cleanFault(raw);
      if (await this.faults.record(fault)) await this.alerts.send(fault);
    } catch (error) {
      this.logger.error('A fault could not be recorded', error instanceof Error ? error.stack : error);
    }
  }
}
