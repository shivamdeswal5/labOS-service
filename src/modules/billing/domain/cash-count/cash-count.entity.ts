import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';

/** The cash in the drawer, counted by a person, beside what should have been there at that moment. Never changed afterwards. */
@Entity('cash_counts')
@Index(['labId', 'countedAt'])
export class CashCount extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'timestamptz', name: 'counted_at' })
  countedAt: Date;

  @Column({ type: 'uuid', name: 'counted_by', nullable: true })
  countedBy: string | null;

  @ManyToOne(() => Profile, { nullable: true })
  @JoinColumn({ name: 'counted_by' })
  counter: Profile | null;

  /** In the drawer before the first patient. */
  @Column({ type: 'decimal', precision: 10, scale: 2, name: 'opening_amount' })
  openingAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, name: 'expected_amount' })
  expectedAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, name: 'counted_amount' })
  countedAmount: number;
}
