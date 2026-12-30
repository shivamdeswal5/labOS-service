import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import type { CollectionRequest } from './collection-request.entity';

@Entity('collection_samples')
@Index(['collectionRequestId'])
@Index(['barcode'])
export class CollectionSample extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'collection_request_id' })
  collectionRequestId: string;

  @ManyToOne('CollectionRequest', (cr: any) => cr.samples, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'collection_request_id' })
  collectionRequest: CollectionRequest;

  /** The lab's own words for what was taken: "2.0 mL EDTA whole blood (purple top)". */
  @Column({ type: 'text' })
  specimen: string;

  /** The number on the tube's label, written before leaving the patient. */
  @Column({ type: 'varchar', length: 100 })
  barcode: string;

  /** Taken, but not among the tubes that reached the lab. */
  @Column({ type: 'boolean', name: 'is_missing', default: false })
  isMissing: boolean;
}
