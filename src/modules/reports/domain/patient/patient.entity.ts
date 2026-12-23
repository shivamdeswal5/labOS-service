import {
  Entity,
  Column,
  DeleteDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { SexEnum, SexEnumMapper } from 'src/modules/shared/domain/enums/sex.enum';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import { labDate } from 'src/modules/shared/domain/lab-day';
import { Report } from '../report/report.entity';
import { ageOn, estimateBirthDate } from './patient-age';

@Entity('patients')
@Index(['labId', 'patientNumber'], { unique: true })
@Index(['labId', 'phone'])
@Index(['labId', 'name'])
export class Patient extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'varchar', length: 50, name: 'patient_number' })
  patientNumber: string;

  @Column({ type: 'text' })
  name: string;

  /** As "2026-12-23". Ages are always worked out from it, because a saved age would never grow. */
  @Column({ type: 'date', name: 'date_of_birth', nullable: true })
  dateOfBirth: string | null;

  /** True when staff typed only an age, so the date of birth was worked out from it. */
  @Column({ type: 'boolean', name: 'is_birth_date_estimated', default: false })
  isBirthDateEstimated: boolean;

  @Column({
    type: 'smallint',
    transformer: createEnumTransformer(SexEnumMapper, SexEnum),
    default: 0,
  })
  sex: SexEnum;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @DeleteDateColumn({ type: 'timestamptz', name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @OneToMany(() => Report, (report) => report.patient)
  reports: Report[];

  /** An exact date of birth wins over a typed age ("5 MOS"). Fields that were not sent stay as they are. */
  recordAge({ dateOfBirth, age }: { dateOfBirth?: string | null; age?: string | null }, now: Date): void {
    if (dateOfBirth) {
      this.dateOfBirth = dateOfBirth.slice(0, 10);
      this.isBirthDateEstimated = false;
    } else if (age) {
      this.dateOfBirth = estimateBirthDate(age, labDate(now));
      this.isBirthDateEstimated = true;
    } else if (dateOfBirth === null || age === null) {
      this.dateOfBirth = null;
      this.isBirthDateEstimated = false;
    }
  }

  /** What the API returns: the saved fields and today's age. */
  toJSON() {
    return { ...this, age: ageOn(this.dateOfBirth, labDate(new Date())) };
  }
}
