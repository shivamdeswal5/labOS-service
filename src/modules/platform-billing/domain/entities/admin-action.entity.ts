import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { AdminActionEnum } from '../enums/admin-action.enum';

/** One line of the history of what Pathiq staff did. Lines are only added, never changed. */
@Entity('admin_actions')
export class AdminAction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 40 })
  action: AdminActionEnum;

  /** Not a foreign key: the line stays when the lab is gone. Null for a change of a plan. */
  @Column({ type: 'uuid', nullable: true, name: 'lab_id' })
  labId: string | null;

  @Column({ type: 'text', name: 'admin_email' })
  adminEmail: string;

  /** What exactly, in words: the days added, the amount, the reason given. */
  @Column({ type: 'text', nullable: true })
  detail: string | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;
}
