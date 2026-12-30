import { GiveMoneyBackDto } from './give-money-back.dto';

export class GiveMoneyBackCommand {
  constructor(
    public readonly invoiceId: string,
    public readonly labId: string,
    /** Profile of the person giving it back. */
    public readonly givenBy: string,
    public readonly dto: GiveMoneyBackDto,
  ) {}
}
