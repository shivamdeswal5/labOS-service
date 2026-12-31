import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  IAdminActionRepository,
  NewAdminAction,
} from '../../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminAction } from '../../../domain/entities/admin-action.entity';

const LISTED = 100;

@Injectable()
export class AdminActionRepository implements IAdminActionRepository {
  constructor(@InjectRepository(AdminAction) private readonly actions: Repository<AdminAction>) {}

  async record(action: NewAdminAction): Promise<void> {
    await this.actions.insert(action);
  }

  async findByLabId(labId: string): Promise<AdminAction[]> {
    return this.actions.find({ where: { labId }, order: { createdAt: 'DESC' }, take: LISTED });
  }
}
