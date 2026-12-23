import { WebSocketEvent } from 'src/modules/shared/domain/common/websocket-event';
import { RealtimeChannelEnum } from 'src/modules/websockets/contracts/enums/realtime-channel.enum';
import { ICriticalAlertPayload } from 'src/modules/websockets/contracts/payloads/report-realtime.payload';
import { RealtimeRoomBuilder } from 'src/modules/websockets/contracts/realtime-room.builder';

/** Goes only to staff who may open reports, because it names the patient and the result. */
export class CriticalResultWebSocketEvent extends WebSocketEvent<ICriticalAlertPayload> {
  readonly channels: string[];
  readonly eventName = RealtimeChannelEnum.ALERT_CRITICAL_VALUE;

  constructor(labId: string, payload: ICriticalAlertPayload) {
    super(labId, payload);
    this.channels = [RealtimeRoomBuilder.clinicalStaff(labId)];
  }
}
