import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Inquiry } from '../../../domain/inquiry/inquiry.entity';
import type { IInquiryRepository, NewInquiry } from '../../../domain/inquiry/interfaces/inquiry.repository.interface';

const LISTED = 200;

@Injectable()
export class InquiryRepository implements IInquiryRepository {
  constructor(@InjectRepository(Inquiry) private readonly inquiries: Repository<Inquiry>) {}

  async add(inquiry: NewInquiry): Promise<void> {
    await this.inquiries.insert(inquiry);
  }

  findLatest(): Promise<Inquiry[]> {
    return this.inquiries
      .createQueryBuilder('inquiry')
      .orderBy('inquiry.answeredAt IS NOT NULL')
      .addOrderBy('inquiry.createdAt', 'DESC')
      .limit(LISTED)
      .getMany();
  }

  async markAnswered(id: string): Promise<boolean> {
    const { affected } = await this.inquiries.update(id, { answeredAt: new Date() });
    return affected === 1;
  }
}
