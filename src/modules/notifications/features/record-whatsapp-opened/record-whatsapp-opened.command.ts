import type { RecordWhatsAppOpenedDto } from './record-whatsapp-opened.dto';

export class RecordWhatsAppOpenedCommand {
  constructor(
    public readonly labId: string,
    public readonly dto: RecordWhatsAppOpenedDto,
  ) {}
}
