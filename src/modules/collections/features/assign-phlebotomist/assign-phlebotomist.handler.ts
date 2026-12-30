import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AssignPhlebotomistCommand } from './assign-phlebotomist.command';
import {
  ICollectionRequestRepository,
  COLLECTION_REQUEST_REPOSITORY,
} from '../../domain/collection/interfaces/collection-request-repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { CollectionRequest } from '../../domain/collection/collection-request.entity';
import { CollectionAssignedEvent } from '../../events/collection-assigned.event';

@Injectable()
export class AssignPhlebotomistHandler {
  constructor(
    @Inject(COLLECTION_REQUEST_REPOSITORY)
    private readonly repo: ICollectionRequestRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(
    command: AssignPhlebotomistCommand,
  ): Promise<CollectionRequest> {
    const { labId, id, dto } = command;

    const collection = await this.repo.findById(id, labId);
    if (!collection) {
      throw new EntityNotFoundException('CollectionRequest', id);
    }

    collection.assignTo({ id: dto.phlebotomistId, name: dto.phlebotomistName }, new Date());
    const saved = await this.repo.save(collection);

    this.eventEmitter.emit(
      'collection.assigned',
      new CollectionAssignedEvent(
        saved.id,
        saved.labId,
        saved.requestNumber,
        dto.phlebotomistId,
        dto.phlebotomistName,
      ),
    );

    return saved;
  }
}
