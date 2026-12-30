import type { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import type { RecordCashCountDto } from './record-cash-count.dto';

export class RecordCashCountCommand {
  constructor(
    public readonly labId: string,
    public readonly counter: Pick<Profile, 'id' | 'fullName'>,
    public readonly dto: RecordCashCountDto,
  ) {}
}
