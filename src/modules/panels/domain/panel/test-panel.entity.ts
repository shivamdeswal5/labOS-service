import {
  Entity,
  Column,
  OneToMany,
  DeleteDateColumn,
  Index,
} from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { PanelSection } from './panel-section.entity';

@Entity('test_panels')
@Index(['labId', 'category'])
@Index(['labId', 'name'])
export class TestPanel extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  category: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  code: string | null;

  /** One entry for each tube or container, e.g. "2.0 mL EDTA whole blood (purple top)": each gets its own sticker. Empty when the lab has not set it: never guess one. */
  @Column({ type: 'text', array: true, default: '{}' })
  specimens: string[];

  /** Turnaround time in minutes. */
  @Column({ type: 'integer', name: 'tat_minutes', nullable: true })
  tatMinutes: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price: number;

  /** What one test costs the lab. Only for the people who set prices, so it is loaded only where asked for. */
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true, select: false })
  cost?: number | null;

  /** False: kept for old reports, but not offered for new samples. */
  @Column({ type: 'boolean', name: 'is_offered', default: true })
  isOffered: boolean;

  /** The patient must come without having eaten. */
  @Column({ type: 'boolean', name: 'needs_fasting', default: false })
  needsFasting: boolean;

  @Column({ type: 'integer', name: 'sort_order', default: 0 })
  sortOrder: number;

  @DeleteDateColumn({ type: 'timestamptz', name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @OneToMany(() => PanelSection, (section) => section.panel, {
    cascade: true,
    eager: true,
  })
  sections: PanelSection[];
}
