import type { CleanFault } from '../clean-fault';
import type { AppFault } from '../app-fault.entity';

export const APP_FAULT_REPOSITORY_TOKEN = Symbol('APP_FAULT_REPOSITORY_TOKEN');

export interface ListedFault extends AppFault {
  labName: string | null;
}

export interface IAppFaultRepository {
  /** Adds the fault or counts it again. True when it is new, or was fixed and is back. */
  record(fault: CleanFault): Promise<boolean>;
  /** Open faults first, then the newest. */
  findLatest(): Promise<ListedFault[]>;
  /** False when there is no such fault. */
  resolve(id: string): Promise<boolean>;
}
