import { Module } from '@nestjs/common';
import { EventsGatewayModule } from './infrastructure/gateways/events-gateway.module';
import { DomainEventsBridgeListener } from './listeners/domain-events-bridge.listener';

@Module({
  imports: [EventsGatewayModule],
  providers: [DomainEventsBridgeListener],
  exports: [EventsGatewayModule],
})
export class WebsocketsModule {}
