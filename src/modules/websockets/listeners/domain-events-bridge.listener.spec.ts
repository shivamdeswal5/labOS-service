import { CriticalResultsFoundEvent } from 'src/modules/reports/events/critical-results-found.event';
import { ReportChangedEvent } from 'src/modules/reports/events/report-changed.event';
import { PaymentRecordedEvent } from 'src/modules/billing/events/payment-recorded.event';
import type { EventsGateway } from '../infrastructure/gateways/events.gateway';
import { DomainEventsBridgeListener } from './domain-events-bridge.listener';

describe('DomainEventsBridgeListener', () => {
  it('sends one alert per critical result, only to staff who may open reports', () => {
    const publishToClients = vi.fn();
    const listener = new DomainEventsBridgeListener({ publishToClients } as unknown as EventsGateway);

    listener.handleCriticalResultsFound(
      new CriticalResultsFoundEvent('report-1', 'lab-1', 'Asha', [
        { parameterName: 'Potassium', value: '7.1', unit: null },
        { parameterName: 'Glucose', value: '30', unit: null },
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

  it('tells clinical staff that a report or a bill changed, and nothing about the patient or the money', () => {
    const publishToClients = vi.fn();
    const listener = new DomainEventsBridgeListener({ publishToClients } as unknown as EventsGateway);

    listener.handleReportChanged(new ReportChangedEvent('report-1', 'lab-1'));
    listener.handlePaymentRecorded(new PaymentRecordedEvent('invoice-1', 'lab-1'));

    const channels = ['lab:lab-1:clinical-staff'];
    expect(publishToClients.mock.calls.map(([message]) => message)).toEqual([
      expect.objectContaining({ event: 'report:changed', channels, payload: { reportId: 'report-1', labId: 'lab-1' } }),
      expect.objectContaining({ event: 'billing:payment_recorded', channels, payload: { invoiceId: 'invoice-1', labId: 'lab-1' } }),
    ]);
  });
});
