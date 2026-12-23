import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  IAiService,
  ClinicalImpressionInput,
  PatientSmartSummary,
} from './interfaces/ai-service.interface';
import { ExternalServiceUnavailableException } from 'src/modules/shared/domain/exceptions/external-service-unavailable.exception';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 15_000;
const SERVICE_NAME = 'AI assistant';

export const ALL_NORMAL_IMPRESSION =
  'All analytical parameters examined fall within normal biological reference intervals for patient age and sex. Advise clinical correlation.';

/**
 * AI text generation via Google Gemini.
 *
 * There is deliberately no template fallback. Returning canned clinical text when the model is
 * unavailable would look like a real AI result to a pathologist or patient. Callers get an
 * ExternalServiceUnavailableException (503) instead, and the UI shows "unavailable, try again".
 */
@Injectable()
export class GeminiService implements IAiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly apiKey: string | undefined;
  private readonly model: string | undefined;

  constructor(configService: ConfigService) {
    this.apiKey = configService.get<string>('GEMINI_API_KEY') || undefined;
    this.model = configService.get<string>('GEMINI_MODEL') || undefined;
    if (!this.apiKey || !this.model) {
      this.logger.warn('GEMINI_API_KEY or GEMINI_MODEL is not set. AI features will report as unavailable.');
    }
  }

  async generateClinicalImpression(input: ClinicalImpressionInput): Promise<string> {
    const abnormalParams = input.parameters.filter((p) => p.isOutOfRange);
    // Rule-based, not a fallback: nothing is out of range, so there is nothing to interpret.
    if (abnormalParams.length === 0) {
      return ALL_NORMAL_IMPRESSION;
    }

    const prompt = `
You are a senior consultant clinical pathologist advising a diagnostic laboratory.
Draft a concise, professional clinical impression for the "Pathologist Remarks" section of a diagnostic report.

PATIENT CONTEXT:
- Age: ${input.patientAge || 'Not recorded'}
- Biological Sex: ${input.patientSex || 'Not recorded'}
- Panels Evaluated: ${input.panelNames.join(', ')}

ABNORMAL / OUT-OF-RANGE PARAMETERS:
${abnormalParams.map((p) => `- ${p.parameterName}: ${p.value} ${p.unit || ''} (Ref: ${p.normalRange || 'not recorded'})`).join('\n')}

ALL OTHER PARAMETERS:
${input.parameters.filter((p) => !p.isOutOfRange).map((p) => `${p.parameterName}: ${p.value}`).join(', ')}

STRICT RULES:
1. Maximum 2 to 3 sentences. Precise medical terminology.
2. Never provide an absolute diagnosis; use cautious phrasing like "Suggestive of", "Consistent with", or "Consider".
3. Recommend relevant clinical correlation or standard confirmatory tests where appropriate.
4. Output ONLY the raw paragraph of remarks. No markdown headings, no greetings, no bullet points.
`;

    const text = await this.generateText(prompt, { temperature: 0.2, maxOutputTokens: 250 });
    return text.trim();
  }

  /**
   * Patient-friendly, bilingual (English + Hindi) educational summary.
   * Educational only: no prescriptions, no "home cures", always directs the patient to their clinician.
   */
  async generatePatientSummary(
    input: ClinicalImpressionInput,
    referringDoctorName?: string | null,
  ): Promise<PatientSmartSummary> {
    const doctorRef = referringDoctorName ? `Dr. ${referringDoctorName.replace(/^Dr\.?\s*/i, '')}` : 'your treating doctor';

    const prompt = `
You are a compassionate healthcare communicator creating a "Smart Health Summary" for a diagnostic laboratory.
Explain laboratory findings to a patient in simple, reassuring, layperson terms in both English and Hindi.

PATIENT:
- Age: ${input.patientAge || 'Not recorded'} | Sex: ${input.patientSex || 'Not recorded'}
- Treating Physician: ${doctorRef}
- Tests: ${input.panelNames.join(', ')}

MEASURED RESULTS:
${input.parameters.map((p) => `- ${p.parameterName}: ${p.value} ${p.unit || ''} (Ref: ${p.normalRange || 'not recorded'}) -> ${p.isOutOfRange ? 'OUT OF RANGE' : 'NORMAL'}`).join('\n')}

MANDATORY RULES:
1. NEVER diagnose diseases or claim that a condition can be "cured at home".
2. NEVER say "you do not need a doctor". Always emphasize discussing results with ${doctorRef}.
3. General nutritional awareness only as general health context, NEVER as medical prescriptions.
4. Hindi must be natural, respectful, and easy to read (Devanagari script).

Respond strictly in valid JSON matching this schema:
{
  "overviewTextEn": "string (1-2 sentences summarizing overall status in English)",
  "overviewTextHi": "string (Hindi translation of overview)",
  "testedCount": number,
  "abnormalCount": number,
  "highlightedParameters": [
    {
      "parameterName": "string",
      "value": "string",
      "unit": "string or null",
      "status": "OPTIMAL" | "ATTENTION_NEEDED",
      "explanationEn": "string (1 plain English sentence explaining what this biomarker does)",
      "explanationHi": "string (Hindi translation)",
      "lifestyleTipEn": "string or null (General wellness/diet context)",
      "lifestyleTipHi": "string or null"
    }
  ],
  "consultationRecommendationEn": "string (Advising review with treating doctor)",
  "consultationRecommendationHi": "string (Hindi translation)"
}
`;

    const text = await this.generateText(prompt, { temperature: 0.2, responseMimeType: 'application/json' });
    return this.parsePatientSummary(text);
  }

  private async generateText(prompt: string, generationConfig: Record<string, unknown>): Promise<string> {
    if (!this.apiKey || !this.model) {
      throw new ExternalServiceUnavailableException(SERVICE_NAME);
    }

    let response: Response;
    try {
      response = await fetch(`${GEMINI_BASE_URL}/${this.model}:generateContent`, {
        method: 'POST',
        // Key in a header, not the URL: URLs end up in proxy and server logs.
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err: unknown) {
      this.logger.error(`Gemini request failed: ${err instanceof Error ? err.message : String(err)}`);
      throw new ExternalServiceUnavailableException(SERVICE_NAME);
    }

    if (!response.ok) {
      this.logger.error(`Gemini API error (${response.status}): ${await response.text()}`);
      throw new ExternalServiceUnavailableException(SERVICE_NAME);
    }

    const data = (await response.json()) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string' || text.trim().length === 0) {
      this.logger.error('Gemini returned no text candidate');
      throw new ExternalServiceUnavailableException(SERVICE_NAME);
    }
    return text;
  }

  private parsePatientSummary(text: string): PatientSmartSummary {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      this.logger.error('Gemini patient summary was not valid JSON');
      throw new ExternalServiceUnavailableException(SERVICE_NAME);
    }
    if (!isPatientSmartSummary(parsed)) {
      this.logger.error('Gemini patient summary did not match the expected shape');
      throw new ExternalServiceUnavailableException(SERVICE_NAME);
    }
    return parsed;
  }
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: unknown }[] } }[];
}

function isPatientSmartSummary(value: unknown): value is PatientSmartSummary {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.overviewTextEn === 'string' &&
    typeof v.overviewTextHi === 'string' &&
    typeof v.consultationRecommendationEn === 'string' &&
    typeof v.consultationRecommendationHi === 'string' &&
    typeof v.testedCount === 'number' &&
    typeof v.abnormalCount === 'number' &&
    Array.isArray(v.highlightedParameters)
  );
}
