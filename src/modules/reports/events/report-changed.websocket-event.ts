import { WebSocketEvent } from 'src/modules/shared/domain/common/websocket-event';
import { RealtimeChannelEnum } from 'src/modules/websockets/contracts/enums/realtime-channel.enum';
import type { IReportChangedPayload } from 'src/modules/websockets/contracts/payloads/report-realtime.payload';
import { RealtimeRoomBuilder } from 'src/modules/websockets/contracts/realtime-room.builder';

/** Tells open screens to ask for fresh data. Says nothing about the patient or the results. */
export class ReportChangedWebSocketEvent extends WebSocketEvent<IReportChangedPayload> {
  readonly channels: string[];
  readonly eventName = RealtimeChannelEnum.REPORT_CHANGED;

  constructor(labId: string, payload: IReportChangedPayload) {
    super(labId, payload);
    this.channels = [RealtimeRoomBuilder.clinicalStaff(labId)];
  }
}
