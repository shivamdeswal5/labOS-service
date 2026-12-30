import { Entity, Column, Index } from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';

@Entity('referring_doctors')
@Index(['labId', 'name'])
@Index(['labId', 'phone'])
export class ReferringDoctor extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  clinic: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
