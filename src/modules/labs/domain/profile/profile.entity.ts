import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  BaseEntity,
} from 'typeorm';
import { Lab } from '../lab/lab.entity';
import { RoleEnum, RoleEnumMapper } from './enums/role.enum';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';

@Entity('profiles')
export class Profile extends BaseEntity {
  
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @ManyToOne(() => Lab, (lab) => lab.profiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lab_id' })
  lab: Lab;

  @Column({ type: 'text', name: 'full_name' })
  fullName: string;

  @Column({
    type: 'smallint',
    transformer: createEnumTransformer(RoleEnumMapper, RoleEnum),
    default: 1,
  })
  role: RoleEnum;

  @Column({ type: 'text', name: 'signature_url', nullable: true })
  signatureUrl: string | null;

  @Column({ type: 'text', nullable: true })
  qualification: string | null;

  /** Registration with the National or a State Medical Council, printed with the signature on reports. */
  @Column({ type: 'text', name: 'council_registration_number', nullable: true })
  councilRegistrationNumber: string | null;

  /** Set when the person was removed from the lab. The row stays: old reports and payments carry their name. */
  @Column({ type: 'timestamptz', name: 'removed_at', nullable: true })
  removedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;

  /**
   * Whether this person may sign off (finalize or amend) a medical report.
   *
   * Indian law requires lab reports to be signed by a registered medical practitioner (Supreme Court order of
   * 12 Dec 2017; Clinical Establishments (Central Government) Amendment Rules 2018). The exact qualification depends on
   * the lab's level and state, so the lab decides whom it designates; the system guarantees the signer is a pathologist
   * or the owner, with a medical council registration number on record. Technicians and phlebotomists never sign.
   */
  canSignReports(): boolean {
    const hasSignatoryRole = this.role === RoleEnum.PATHOLOGIST || this.role === RoleEnum.OWNER;
    const isRegisteredPractitioner = Boolean(this.councilRegistrationNumber?.trim());
    return hasSignatoryRole && isRegisteredPractitioner && !this.removedAt;
  }
}
