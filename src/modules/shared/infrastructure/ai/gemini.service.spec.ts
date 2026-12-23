import { describe, it, expect, vi, afterEach } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { ALL_NORMAL_IMPRESSION, GeminiService } from './gemini.service';
import { ClinicalImpressionInput } from './interfaces/ai-service.interface';
import { ExternalServiceUnavailableException } from 'src/modules/shared/domain/exceptions/external-service-unavailable.exception';

function config(values: Record<string, string | undefined>): ConfigService {
  return { get: (key: string) => values[key] } as unknown as ConfigService;
}

const configured = config({ GEMINI_API_KEY: 'test-key', GEMINI_MODEL: 'test-model' });

const abnormalInput: ClinicalImpressionInput = {
  patientAge: '45 Y',
  patientSex: 'FEMALE',
  panelNames: ['Complete Blood Count (CBC)'],
  parameters: [
    { parameterName: 'Hemoglobin (Hb)', value: '8.4', unit: 'g/dL', normalRange: '12-15', isOutOfRange: true },
    { parameterName: 'Platelet Count', value: '2.5', unit: 'Lakh/cumm', normalRange: '1.5-4.5', isOutOfRange: false },
  ],
};

function mockFetch(response: Partial<Response> | Error) {
  const fn =
    response instanceof Error
      ? vi.fn().mockRejectedValue(response)
      : vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '', ...response });
  vi.stubGlobal('fetch', fn);
  return fn;
}

function geminiText(text: string) {
  return { json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) };
}

describe('GeminiService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the rule-based normal impression without calling the API when nothing is out of range', async () => {
    const fetchFn = mockFetch(new Error('should not be called'));
    const input = { ...abnormalInput, parameters: abnormalInput.parameters.map((p) => ({ ...p, isOutOfRange: false })) };

    await expect(new GeminiService(config({})).generateClinicalImpression(input)).resolves.toBe(ALL_NORMAL_IMPRESSION);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('reports unavailable instead of inventing text when the key or model is not configured', async () => {
    const fetchFn = mockFetch(new Error('should not be called'));
    const service = new GeminiService(config({ GEMINI_API_KEY: 'k' }));

    await expect(service.generateClinicalImpression(abnormalInput)).rejects.toBeInstanceOf(ExternalServiceUnavailableException);
    await expect(service.generatePatientSummary(abnormalInput)).rejects.toBeInstanceOf(ExternalServiceUnavailableException);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('reports unavailable when the API returns an error status', async () => {
    mockFetch({ ok: false, status: 404, text: async () => 'model not found' });
    await expect(new GeminiService(configured).generateClinicalImpression(abnormalInput)).rejects.toBeInstanceOf(
      ExternalServiceUnavailableException,
    );
  });

  it('reports unavailable when the network call fails or times out', async () => {
    mockFetch(new Error('timeout'));
    await expect(new GeminiService(configured).generateClinicalImpression(abnormalInput)).rejects.toBeInstanceOf(
      ExternalServiceUnavailableException,
    );
  });

  it('sends the key in a header, not the URL, and returns the model text', async () => {
    const fetchFn = mockFetch(geminiText('  Suggestive of anemia. Advise iron studies.  '));

    await expect(new GeminiService(configured).generateClinicalImpression(abnormalInput)).resolves.toBe(
      'Suggestive of anemia. Advise iron studies.',
    );
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).not.toContain('test-key');
    expect(url).toContain('/test-model:generateContent');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
  });

  it('rejects a patient summary that is not the expected JSON shape', async () => {
    mockFetch(geminiText('{"overviewTextEn": "only one field"}'));
    await expect(new GeminiService(configured).generatePatientSummary(abnormalInput)).rejects.toBeInstanceOf(
      ExternalServiceUnavailableException,
    );
  });

  it('returns a well-formed patient summary from the model', async () => {
    const summary = {
      overviewTextEn: 'One value needs attention.',
      overviewTextHi: 'एक मान पर ध्यान देने की आवश्यकता है।',
      testedCount: 2,
      abnormalCount: 1,
      highlightedParameters: [],
      consultationRecommendationEn: 'Please discuss with your doctor.',
      consultationRecommendationHi: 'कृपया अपने डॉक्टर से चर्चा करें।',
    };
    mockFetch(geminiText(JSON.stringify(summary)));
    await expect(new GeminiService(configured).generatePatientSummary(abnormalInput)).resolves.toEqual(summary);
  });
});
