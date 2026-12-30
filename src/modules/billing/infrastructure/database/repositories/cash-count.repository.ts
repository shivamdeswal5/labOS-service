import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CashCount } from 'src/modules/billing/domain/cash-count/cash-count.entity';
import type { CashMoved } from 'src/modules/billing/domain/cash-count/cash-drawer';
import type { DayReceipts, ICashCountRepository } from 'src/modules/billing/domain/cash-count/interfaces/cash-count-repository.interface';
import { Expense } from 'src/modules/billing/domain/expense/expense.entity';
import { PaymentMethodEnum, PaymentMethodEnumMapper } from 'src/modules/billing/domain/invoice/enums/payment-method.enum';
import { InvoicePayment } from 'src/modules/billing/domain/invoice/invoice-payment.entity';
import { LAB_TIME_ZONE, labDate, startOfLabDay } from 'src/modules/shared/domain/lab-day';

const CASH = PaymentMethodEnumMapper[PaymentMethodEnum.CASH];
const METHODS = Object.values(PaymentMethodEnum);

@Injectable()
export class CashCountRepository implements ICashCountRepository {
  constructor(
    @InjectRepository(CashCount)
    private readonly cashCountRepo: Repository<CashCount>,
    private readonly dataSource: DataSource,
  ) {}

  async findLatest(labId: string): Promise<CashCount | null> {
    return this.cashCountRepo.findOne({ where: { labId }, relations: { counter: true }, order: { countedAt: 'DESC' } });
  }

  async create(data: Partial<CashCount>): Promise<CashCount> {
    return this.cashCountRepo.save(this.cashCountRepo.create(data));
  }

  async sumCashMovedToday(labId: string, now: Date): Promise<CashMoved> {
    const [received, spent] = await Promise.all([
      this.dataSource
        .getRepository(InvoicePayment)
        .createQueryBuilder('payment')
        .select('COALESCE(SUM(payment.amount), 0)', 'amount')
        .where('payment.lab_id = :labId AND payment.payment_method = :cash AND payment.paid_at >= :startOfDay', {
          labId,
          cash: CASH,
          startOfDay: startOfLabDay(now),
        })
        .getRawOne<{ amount: string }>(),
      this.dataSource
        .getRepository(Expense)
        .createQueryBuilder('expense')
        .select('COALESCE(SUM(expense.amount), 0)', 'amount')
        .where('expense.lab_id = :labId AND expense.payment_method = :cash AND expense.expense_date = :today', { labId, cash: CASH, today: labDate(now) })
        .getRawOne<{ amount: string }>(),
    ]);
    return { received: Number(received?.amount), spent: Number(spent?.amount) };
  }

  async sumReceiptsByDay(labId: string, since: Date): Promise<DayReceipts[]> {
    const day = `to_char(payment.paid_at AT TIME ZONE '${LAB_TIME_ZONE}', 'YYYY-MM-DD')`;
    const rows = await this.dataSource
      .getRepository(InvoicePayment)
      .createQueryBuilder('payment')
      .select(day, 'date')
      .addSelect('payment.payment_method', 'method')
      .addSelect('SUM(payment.amount)', 'amount')
      .where('payment.lab_id = :labId AND payment.paid_at >= :since', { labId, since })
      .groupBy(day)
      .addGroupBy('payment.payment_method')
      .orderBy('date')
      .getRawMany<{ date: string; method: number; amount: string }>();
    return rows.map(({ date, method, amount }) => ({
      date,
      paymentMethod: METHODS.find((name) => PaymentMethodEnumMapper[name] === method) ?? PaymentMethodEnum.OTHER,
      amount: Number(amount),
    }));
  }
}
