import { WebSocketEvent } from 'src/modules/shared/domain/common/websocket-event';
import { RealtimeChannelEnum } from 'src/modules/websockets/contracts/enums/realtime-channel.enum';
import type { IPaymentRecordedPayload } from 'src/modules/websockets/contracts/payloads/billing-realtime.payload';
import { RealtimeRoomBuilder } from 'src/modules/websockets/contracts/realtime-room.builder';

/** Tells open screens to ask for fresh data. Carries no amount. */
export class PaymentRecordedWebSocketEvent extends WebSocketEvent<IPaymentRecordedPayload> {
  readonly channels: string[];
  readonly eventName = RealtimeChannelEnum.BILLING_PAYMENT_RECORDED;

  constructor(labId: string, payload: IPaymentRecordedPayload) {
    super(labId, payload);
    this.channels = [RealtimeRoomBuilder.clinicalStaff(labId)];
  }
}
