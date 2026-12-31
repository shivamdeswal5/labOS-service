import type { AdminAction } from '../../entities/admin-action.entity';

export type NewAdminAction = Pick<AdminAction, 'action' | 'labId' | 'adminEmail'> & { detail?: string | null };

export interface IAdminActionRepository {
  record(action: NewAdminAction): Promise<void>;
  /** Newest first. */
  findByLabId(labId: string): Promise<AdminAction[]>;
}

export const ADMIN_ACTION_REPOSITORY_TOKEN = Symbol('IAdminActionRepository');
