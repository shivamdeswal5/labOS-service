import { FaultSourceEnum } from '../../domain/app-fault/enums/fault-source.enum';
import type { IAppFaultRepository } from '../../domain/app-fault/interfaces/app-fault.repository.interface';
import type { FaultAlertService } from '../../infrastructure/alerts/fault-alert.service';
import { RecordFaultHandler } from './record-fault.handler';

describe('RecordFaultHandler', () => {
  const faults = { record: vi.fn() };
  const alerts = { send: vi.fn() };
  const handler = new RecordFaultHandler(faults as unknown as IAppFaultRepository, alerts as unknown as FaultAlertService);
  const fault = { source: FaultSourceEnum.API, message: 'bad value "Asha"', path: '/patients?search=Asha' };

  beforeEach(() => vi.resetAllMocks());

  it('tells us about a new fault, without what a person typed', async () => {
    faults.record.mockResolvedValue(true);
    await handler.execute(fault);
    expect(alerts.send).toHaveBeenCalledOnce();
    expect(JSON.stringify([faults.record.mock.calls, alerts.send.mock.calls])).not.toContain('Asha');
  });

  it('only counts a fault that we know already', async () => {
    faults.record.mockResolvedValue(false);
    await handler.execute(fault);
    expect(alerts.send).not.toHaveBeenCalled();
  });

  it('never fails, even when the database or the alert does', async () => {
    faults.record.mockRejectedValueOnce(new Error('database down'));
    await expect(handler.execute(fault)).resolves.toBeUndefined();
    faults.record.mockResolvedValue(true);
    alerts.send.mockRejectedValue(new Error('chat down'));
    await expect(handler.execute(fault)).resolves.toBeUndefined();
  });
});
