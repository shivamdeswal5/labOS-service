import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import { PaymentMethodEnum, PaymentMethodEnumMapper } from './enums/payment-method.enum';
import { Invoice } from './invoice.entity';

/**
 * Money taken from a patient at one moment. A bill can have several: an advance, and the rest after the report.
 * Money given back is a row of its own with a negative amount, so every sum over payments stays right.
 */
@Entity('invoice_payments')
@Index(['invoiceId'])
@Index(['labId', 'paidAt'])
export class InvoicePayment extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'uuid', name: 'invoice_id' })
  invoiceId: string;

  @ManyToOne(() => Invoice, (invoice) => invoice.payments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'smallint', name: 'payment_method', transformer: createEnumTransformer(PaymentMethodEnumMapper, PaymentMethodEnum) })
  paymentMethod: PaymentMethodEnum;

  @Column({ type: 'timestamptz', name: 'paid_at' })
  paidAt: Date;

  /** Profile of the person who took the money. Null when that person was removed from the lab. */
  @Column({ type: 'uuid', name: 'taken_by', nullable: true })
  takenBy: string | null;

  @ManyToOne(() => Profile, { nullable: true })
  @JoinColumn({ name: 'taken_by' })
  taker: Profile | null;

  /** For example the UPI reference number, or why money was given back. Printed on the receipt. */
  @Column({ type: 'text', nullable: true })
  note: string | null;
}
