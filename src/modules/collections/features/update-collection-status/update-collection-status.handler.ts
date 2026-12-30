import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UpdateCollectionStatusCommand } from './update-collection-status.command';
import {
  ICollectionRequestRepository,
  COLLECTION_REQUEST_REPOSITORY,
} from '../../domain/collection/interfaces/collection-request-repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { CollectionRequest } from '../../domain/collection/collection-request.entity';
import { CollectionStatusEnum } from '../../domain/collection/enums/collection-status.enum';
import { CollectionStatusUpdatedEvent } from '../../events/collection-status-updated.event';
import type { UpdateCollectionStatusDto, VisitStep } from './update-collection-status.dto';

const STEPS: Record<VisitStep, (visit: CollectionRequest, dto: UpdateCollectionStatusDto, now: Date) => void> = {
  [CollectionStatusEnum.IN_TRANSIT]: (visit, _dto, now) => visit.leaveLab(now),
  [CollectionStatusEnum.SAMPLE_COLLECTED]: (visit, { samples = [], ...answers }, now) => visit.takeSamples({ samples, ...answers }, now),
  [CollectionStatusEnum.DELIVERED_TO_LAB]: (visit, { missingSampleIds = [] }, now) => visit.arriveAtLab(missingSampleIds, now),
};

@Injectable()
export class UpdateCollectionStatusHandler {
  constructor(
    @Inject(COLLECTION_REQUEST_REPOSITORY)
    private readonly repo: ICollectionRequestRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(
    command: UpdateCollectionStatusCommand,
  ): Promise<CollectionRequest> {
    const { labId, id, dto } = command;

    const collection = await this.repo.findById(id, labId);
    if (!collection) {
      throw new EntityNotFoundException('CollectionRequest', id);
    }

    const previousStatus = collection.status;
    STEPS[dto.status](collection, dto, new Date());
    const saved = await this.repo.save(collection);

    this.eventEmitter.emit(
      'collection.status_updated',
      new CollectionStatusUpdatedEvent(
        saved.id,
        saved.labId,
        saved.requestNumber,
        previousStatus,
        saved.status,
      ),
    );

    return saved;
  }
}
