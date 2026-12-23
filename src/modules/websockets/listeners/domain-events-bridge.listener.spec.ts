import { CriticalResultsFoundEvent } from 'src/modules/reports/events/critical-results-found.event';
import type { EventsGateway } from '../infrastructure/gateways/events.gateway';
import { DomainEventsBridgeListener } from './domain-events-bridge.listener';

describe('DomainEventsBridgeListener', () => {
  it('sends one alert per critical result, only to staff who may open reports', () => {
    const publishToClients = vi.fn();
    const listener = new DomainEventsBridgeListener({ publishToClients } as unknown as EventsGateway);

    listener.handleCriticalResultsFound(
      new CriticalResultsFoundEvent('report-1', 'lab-1', 'Asha', [
        { parameterName: 'Potassium', value: '7.1' },
        { parameterName: 'Glucose', value: '30' },
      ]),
    );

    expect(publishToClients).toHaveBeenCalledTimes(2);
    expect(publishToClients).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'alert:critical_value',
        channels: ['lab:lab-1:clinical-staff'],
        payload: { reportId: 'report-1', labId: 'lab-1', patientName: 'Asha', parameterName: 'Potassium', value: '7.1' },
      }),
    );
  });
});
