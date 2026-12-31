import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PaymentStatusEnum } from '../../../domain/enums/platform-billing.enums';

/** What each lab has paid us in all, in rupees. A lab that never paid is not in the map. */
@Injectable()
export class LabIncomeQuery {
  constructor(private readonly dataSource: DataSource) {}

  async findAll(): Promise<Map<string, number>> {
    const rows = await this.dataSource.query<{ lab_id: string; paid: number }[]>(
      `SELECT lab_id, (sum(amount_in_paise) / 100.0)::float AS paid
       FROM platform_payments
       WHERE status = $1
       GROUP BY lab_id`,
      [PaymentStatusEnum.SUCCESS],
    );
    return new Map(rows.map(({ lab_id, paid }) => [lab_id, paid]));
  }
}
