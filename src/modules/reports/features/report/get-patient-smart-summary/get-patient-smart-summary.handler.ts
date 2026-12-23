import { Inject, Injectable } from '@nestjs/common';
import { GetPatientSmartSummaryQuery } from './get-patient-smart-summary.query';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import {
  IAiService,
  AI_SERVICE_TOKEN,
  ClinicalImpressionInput,
  ParameterClinicalData,
  PatientSmartSummary,
} from 'src/modules/shared/infrastructure/ai/interfaces/ai-service.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';

@Injectable()
export class GetPatientSmartSummaryHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(AI_SERVICE_TOKEN)
    private readonly aiService: IAiService,
  ) {}

  async execute(query: GetPatientSmartSummaryQuery): Promise<PatientSmartSummary> {
    const { token } = query;
    const report = await this.reportRepository.findByShareToken(token);

    if (!report) {
      throw new EntityNotFoundException('Report');
    }

    report.ensureReadableByPatient(new Date());

    const panelNames: string[] = [];
    const allParameters: ParameterClinicalData[] = [];

    const savedValuesMap = new Map<string, { value: string; isOutOfRange: boolean }>();
    for (const val of report.values || []) {
      if (val.parameterId) {
        savedValuesMap.set(val.parameterId, {
          value: val.value,
          isOutOfRange: val.isOutOfRange ?? false,
        });
      }
    }

    for (const panel of report.printedPanels()) {
      panelNames.push(panel.name);
      for (const param of panel.sections.flatMap((section) => section.parameters)) {
        const saved = savedValuesMap.get(param.id);
        if (!saved || !saved.value) continue;

        allParameters.push({
          parameterName: param.name,
          value: saved.value,
          unit: param.unit || null,
          normalRange: typeof param.normalRange === 'string' ? param.normalRange : null,
          isOutOfRange: saved.isOutOfRange,
        });
      }
    }

    const patient = report.printedPatient();
    const input: ClinicalImpressionInput = {
      patientAge: patient.age?.label ?? null,
      patientSex: patient.sex ?? null,
      panelNames,
      parameters: allParameters,
    };

    return this.aiService.generatePatientSummary(input, null);
  }
}
