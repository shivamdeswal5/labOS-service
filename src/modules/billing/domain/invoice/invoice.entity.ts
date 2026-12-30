import { Entity, Column, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { Patient } from 'src/modules/reports/domain/patient/patient.entity';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import {
  PaymentStatusEnum,
  PaymentStatusEnumMapper,
} from './enums/payment-status.enum';
import type { PaymentMethodEnum } from './enums/payment-method.enum';
import { MoreThanDueException } from './exceptions/more-than-due.exception';
import { MoreThanPaidException } from './exceptions/more-than-paid.exception';
import { InvoiceItem } from './invoice-item.entity';
import { InvoicePayment } from './invoice-payment.entity';

export interface TakenPayment {
  amount: number;
  paymentMethod: PaymentMethodEnum;
  paidAt: Date;
  /** Profile of the person who took the money. */
  takenBy: string | null;
  note?: string | null;
}

/** Whole paise, so that 0.1 + 0.2 is 0.3. */
const toPaise = (amount: number | string) => Math.round(Number(amount) * 100);

@Entity('invoices')
@Index(['labId', 'invoiceNumber'], { unique: true })
@Index(['labId', 'patientId'])
@Index(['labId', 'reportId'])
@Index(['labId', 'paymentStatus'])
@Index(['labId', 'createdAt'])
export class Invoice extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'uuid', name: 'patient_id' })
  patientId: string;

  @Column({ type: 'uuid', name: 'report_id', nullable: true })
  reportId: string | null;

  @Column({ type: 'varchar', length: 50, name: 'invoice_number' })
  invoiceNumber: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  subtotal: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  discount: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    name: 'total_amount',
    default: 0,
  })
  totalAmount: number;

  /** The sum of the payments, kept here so lists and filters need not add them up. */
  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    name: 'paid_amount',
    default: 0,
  })
  paidAmount: number;

  @Column({
    type: 'smallint',
    name: 'payment_status',
    transformer: createEnumTransformer(PaymentStatusEnumMapper, PaymentStatusEnum),
    default: 0,
  })
  paymentStatus: PaymentStatusEnum;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** Joined where a list shows who paid. */
  @ManyToOne(() => Patient, { createForeignKeyConstraints: false, persistence: false })
  @JoinColumn({ name: 'patient_id' })
  patient: Patient | null;

  @OneToMany(() => InvoiceItem, (item) => item.invoice, { cascade: true })
  items: InvoiceItem[];

  /** Never written by saving a bill: TypeORM would delete the payments missing from this list. Each is saved by itself. */
  @OneToMany(() => InvoicePayment, (payment) => payment.invoice, { persistence: false })
  payments: InvoicePayment[];

  /** What the patient still has to pay. Postgres decimals arrive as text. */
  amountDue(): number {
    if (this.paymentStatus === PaymentStatusEnum.REFUNDED) return 0;
    return Math.max(0, toPaise(this.totalAmount) - toPaise(this.paidAmount ?? 0)) / 100;
  }

  /**
   * Counts a payment and returns it. Save both the bill and the payment. More than is due is refused: it is a typing
   * mistake, or the bill was paid at another counter.
   */
  takePayment({ amount, paymentMethod, paidAt, takenBy, note }: TakenPayment): InvoicePayment {
    const due = this.amountDue();
    if (toPaise(amount) > toPaise(due)) throw new MoreThanDueException(due);

    const payment = new InvoicePayment();
    Object.assign(payment, { labId: this.labId, invoiceId: this.id, amount: toPaise(amount) / 100, paymentMethod, paidAt, takenBy, note: note || null });
    this.paidAmount = (toPaise(this.paidAmount ?? 0) + toPaise(amount)) / 100;
    this.paymentStatus = this.amountDue() === 0 ? PaymentStatusEnum.PAID : PaymentStatusEnum.PARTIALLY_PAID;
    return payment;
  }

  /** Gives money back and closes the bill: nothing more is asked for. Never more than was paid. */
  giveMoneyBack({ amount, paymentMethod, paidAt, takenBy, note }: TakenPayment): InvoicePayment {
    const paid = toPaise(this.paidAmount ?? 0);
    if (toPaise(amount) > paid) throw new MoreThanPaidException(paid / 100);

    const payment = new InvoicePayment();
    Object.assign(payment, { labId: this.labId, invoiceId: this.id, amount: -toPaise(amount) / 100, paymentMethod, paidAt, takenBy, note: note || null });
    this.paidAmount = (paid - toPaise(amount)) / 100;
    this.paymentStatus = PaymentStatusEnum.REFUNDED;
    return payment;
  }
}
