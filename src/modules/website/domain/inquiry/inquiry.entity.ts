import { Column, Entity } from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import { SamplesPerDayEnum, SamplesPerDayEnumMapper } from './enums/samples-per-day.enum';

/** What someone wrote to us on the website. The countries tell us where to open next. */
@Entity('website_inquiries')
export class Inquiry extends BaseDomainEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 160, name: 'lab_name' })
  labName: string;

  @Column({ type: 'varchar', length: 80 })
  country: string;

  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone: string | null;

  @Column({ type: 'smallint', name: 'samples_per_day', transformer: createEnumTransformer(SamplesPerDayEnumMapper, SamplesPerDayEnum) })
  samplesPerDay: SamplesPerDayEnum;

  @Column({ type: 'text', nullable: true })
  message: string | null;

  @Column({ type: 'timestamptz', name: 'answered_at', nullable: true })
  answeredAt: Date | null;
}
