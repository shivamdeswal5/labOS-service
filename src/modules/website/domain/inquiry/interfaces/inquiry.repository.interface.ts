import type { Inquiry } from '../inquiry.entity';

export const INQUIRY_REPOSITORY_TOKEN = Symbol('INQUIRY_REPOSITORY_TOKEN');

export type NewInquiry = Pick<Inquiry, 'name' | 'labName' | 'country' | 'email' | 'samplesPerDay'> & Partial<Pick<Inquiry, 'phone' | 'message'>>;

export interface IInquiryRepository {
  add(inquiry: NewInquiry): Promise<void>;
  /** Those to answer first, then the newest. */
  findLatest(): Promise<Inquiry[]>;
  /** False when there is no such inquiry. */
  markAnswered(id: string): Promise<boolean>;
}
