import { describe, it, expect } from 'vitest';
import { ReportPdfGeneratorService } from './report-pdf-generator.service';
import { PDF_LAYOUT_CONSTANTS, resolvePdfPrintLayout } from './report-pdf-layout.helper';
import { Report } from '../../domain/report/report.entity';
import { Patient } from '../../domain/patient/patient.entity';
import { ReportValue } from '../../domain/report/report-value.entity';
import { PanelParameter } from 'src/modules/panels/domain/panel/panel-parameter.entity';
import { Lab } from 'src/modules/labs/domain/lab/lab.entity';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import type { PrintedPanel } from 'src/modules/reports/domain/report/printed-panel';
import { NormalRangeTypeEnum } from 'src/modules/panels/domain/panel/enums/normal-range-type.enum';
import { ReportStatusEnum } from '../../domain/report/enums/report-status.enum';

function createFixtureLab(printSettings?: Record<string, unknown> | null): Lab {
  const lab = new Lab();
  lab.id = 'lab-1';
  lab.name = 'Apex Diagnostic & Research Centre';
  lab.address = '123 Civil Lines, New Delhi';
  lab.phoneNumbers = ['+91 9876543210', '+91 11 23456789'];
  lab.tagline = 'Excellence in Pathology & Diagnostics';
  lab.accentColor = '#1e3a8a';
  lab.footerNote = 'Custom Station Legal Footer Disclaimer';
  lab.printSettings = printSettings ?? null;
  return lab;
}

function createFixtureReport(): { report: Report; pathologist: Profile } {
  const patient = new Patient();
  patient.id = 'pat-1';
  patient.name = 'Rajesh Kumar';
  patient.dateOfBirth = '1984-03-10';
  patient.sex = SexEnum.MALE;
  patient.patientNumber = 'P-2026-0042';
  patient.phone = '+91 9811122233';

  const param1 = new PanelParameter();
  param1.id = 'param-1';
  param1.name = 'Hemoglobin';
  param1.unit = 'g/dL';
  param1.method = 'Cyanmethemoglobin';
  param1.normalRange = {
    type: NormalRangeTypeEnum.GENDER_SPECIFIC,
    male: { min: 13.0, max: 17.0 },
    female: { min: 12.0, max: 15.5 },
  };

  const val1 = new ReportValue();
  val1.id = 'val-1';
  val1.parameterId = 'param-1';
  val1.parameter = param1;
  val1.value = '14.5';
  val1.isOutOfRange = false;

  const param2 = new PanelParameter();
  param2.id = 'param-2';
  param2.name = 'Fasting Blood Sugar';
  param2.unit = 'mg/dL';
  param2.method = 'GOD-POD';
  param2.normalRange = {
    type: NormalRangeTypeEnum.NUMERIC,
    min: 70,
    max: 100,
  };

  const val2 = new ReportValue();
  val2.id = 'val-2';
  val2.parameterId = 'param-2';
  val2.parameter = param2;
  val2.value = '145';
  val2.isOutOfRange = true;

  const report = new Report();
  report.id = 'rep-1';
  report.labId = 'lab-1';
  report.patientId = 'pat-1';
  report.patient = patient;
  report.reportNumber = 'REP-2026-00100';
  report.shareToken = 'tok_secure_random_verification_1234567890';
  report.sampleCollectedAt = new Date('2026-09-08T07:30:00Z');
  report.status = ReportStatusEnum.FINALIZED;
  report.finalizedAt = new Date('2026-09-08T11:00:00Z');
  report.remarks = 'Mild fasting hyperglycemia noted. Advised HbA1c correlation.';
  report.values = [val1, val2];

  const pathologist = new Profile();
  pathologist.id = 'prof-1';
  pathologist.fullName = 'Dr. Sunita Deshmukh';
  pathologist.qualification = 'M.D. (Pathology), D.N.B.';
  pathologist.role = RoleEnum.PATHOLOGIST;

  return { report, pathologist };
}

describe('resolvePdfPrintLayout', () => {
  it('defaults to PLAIN standard layout when printSettings is null', () => {
    const layout = resolvePdfPrintLayout(null);
    expect(layout.stationeryType).toBe('PLAIN');
    expect(layout.suppressHeader).toBe(false);
    expect(layout.suppressFooterNote).toBe(false);
    expect(layout.contentTopY).toBe(PDF_LAYOUT_CONSTANTS.pageMarginPt);
    expect(layout.footerY).toBe(PDF_LAYOUT_CONSTANTS.standardFooterY);
  });

  it('converts headerMarginMm to PDF points and clamps extreme limits in PREPRINTED_HEADER mode', () => {
    const standardOffset = resolvePdfPrintLayout({
      stationeryType: 'PREPRINTED_HEADER',
      headerMarginMm: 50,
    });
    expect(standardOffset.suppressHeader).toBe(true);
    expect(standardOffset.suppressFooterNote).toBe(false);
    expect(standardOffset.contentTopY).toBe(Math.round(50 * PDF_LAYOUT_CONSTANTS.ptPerMm));

    const clamped = resolvePdfPrintLayout({
      stationeryType: 'PREPRINTED_HEADER',
      headerMarginMm: 200,
    });
    expect(clamped.headerMarginMm).toBe(PDF_LAYOUT_CONSTANTS.maxHeaderMm);
  });

  it('suppresses both digital header and bottom footer note and shifts signature band in PREPRINTED_HEADER_AND_FOOTER mode', () => {
    const layout = resolvePdfPrintLayout({
      stationeryType: 'PREPRINTED_HEADER_AND_FOOTER',
      headerMarginMm: 48,
      footerMarginMm: 45,
    });
    expect(layout.suppressHeader).toBe(true);
    expect(layout.suppressFooterNote).toBe(true);
    expect(layout.footerY).toBeLessThan(PDF_LAYOUT_CONSTANTS.standardFooterY);
    expect(layout.pageBreakY).toBeLessThan(layout.footerY);
  });
});

function extractPdfAsciiText(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  let output = '';
  const hexRegex = /<([0-9a-fA-F]+)>/g;
  for (const match of raw.matchAll(hexRegex)) {
    const hex = match[1];
    for (let i = 0; i + 1 < hex.length; i += 2) {
      const code = Number.parseInt(hex.slice(i, i + 2), 16);
      if (code >= 32 && code <= 126) {
        output += String.fromCharCode(code);
      }
    }
  }
  return output;
}

describe('ReportPdfGeneratorService', () => {
  const service = new ReportPdfGeneratorService();

  it('generates a valid, non-empty A4 PDF buffer with %PDF- header', async () => {
    const lab = createFixtureLab();
    const { report, pathologist } = createFixtureReport();

    const buffer = await service.generatePdf({
      report,
      lab,
      pathologist,
      referringDoctor: {
        id: 'doc-1',
        labId: 'lab-1',
        name: 'Dr. A. K. Verma',
      } as any,
      publicReportUrl: 'https://app.example.com/v/token',
    });

    expect(buffer).toBeDefined();
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 7).toString('ascii')).toMatch(/^%PDF-1\./);
  });

  it('carries the lab header also for a lab that prints on its own paper', async () => {
    const labPlain = createFixtureLab({ stationeryType: 'PLAIN' });
    const labPreprinted = createFixtureLab({
      stationeryType: 'PREPRINTED_HEADER',
      headerMarginMm: 52,
    });
    const { report, pathologist } = createFixtureReport();

    const plainText = extractPdfAsciiText(
      await service.generatePdf({ report, lab: labPlain, pathologist, publicReportUrl: 'https://app.example.com/v/token', compress: false }),
    );
    const preprintedText = extractPdfAsciiText(
      await service.generatePdf({ report, lab: labPreprinted, pathologist, publicReportUrl: 'https://app.example.com/v/token', compress: false }),
    );

    expect(plainText).toContain('Excellence in Pathology');
    expect(plainText).toContain('Custom Station Legal Footer Disclaimer');

    expect(preprintedText).toContain('Excellence in Pathology');
    expect(preprintedText).toContain('Custom Station Legal Footer Disclaimer');
    expect(preprintedText).toContain('Hemoglobin');
  });

  it('carries the footer note also for a lab with a printed footer', async () => {
    const labBoth = createFixtureLab({
      stationeryType: 'PREPRINTED_HEADER_AND_FOOTER',
      headerMarginMm: 48,
      footerMarginMm: 36,
    });
    const { report, pathologist } = createFixtureReport();

    const pdfText = extractPdfAsciiText(
      await service.generatePdf({ report, lab: labBoth, pathologist, publicReportUrl: 'https://app.example.com/v/token', compress: false }),
    );

    expect(pdfText).toContain('Custom Station Legal Footer Disclaimer');
    expect(pdfText).toContain('Hemoglobin');
    expect(pdfText).toContain('Digitally Verified & Authorized');
  });

  describe('prints only real data on a medical report', () => {
    const url = 'https://app.example.com/v/token';

    it('prints every ordered test under its own panel, and "-" for a test without a result', async () => {
      const { report, pathologist } = createFixtureReport();
      const [haemoglobin, sugar] = report.values.map(({ parameter }) => parameter);
      const toPanel = (id: string, name: string, parameter: PanelParameter) =>
        ({ id, name, category: null, specimenType: null, sections: [{ id: `${id}-s`, name: 'Main', sortOrder: 1, parameters: [parameter] }] }) as unknown as PrintedPanel;
      report.signedPanels = [toPanel('blood', 'Blood count', haemoglobin), toPanel('sugar', 'Sugar', sugar)];
      report.values = report.values.filter(({ parameterId }) => parameterId === haemoglobin.id);

      const text = extractPdfAsciiText(await service.generatePdf({ report, lab: createFixtureLab(), pathologist, publicReportUrl: url, compress: false }));

      expect(text.split('Hemoglobin14.5Normal')).toHaveLength(2);
      expect(text).toContain('SUGARFasting Blood Sugar--mg/dL70 - 100');
    });

    it('says Normal only for a result that was compared with a range', async () => {
      const { report, pathologist } = createFixtureReport();
      const generate = async () =>
        extractPdfAsciiText(await service.generatePdf({ report, lab: createFixtureLab(), pathologist, publicReportUrl: url, compress: false }));
      expect(await generate()).toContain('14.5Normal');

      report.values[0].value = 'haemolysed';
      const text = await generate();
      expect(text).toContain('haemolysed-');
      expect(text).not.toContain('Normal');
    });

    it.each([
      ['145', 'HIGH'],
      ['60', 'LOW'],
      ['30', 'CRITICAL LOW'],
      ['450', 'CRITICAL HIGH'],
    ])('prints in which direction a result of %s is abnormal: %s', async (value, flag) => {
      const { report, pathologist } = createFixtureReport();
      const [, sugar] = report.values;
      sugar.value = value;
      sugar.parameter.normalRange = { type: NormalRangeTypeEnum.NUMERIC, min: 70, max: 100, panicLow: 40, panicHigh: 400 };

      const text = extractPdfAsciiText(await service.generatePdf({ report, lab: createFixtureLab(), pathologist, publicReportUrl: url, compress: false }));
      expect(text).toContain(`Fasting Blood Sugar${value}${flag}mg/dL`);
    });

    it('never claims NABL/ISO accreditation the lab has not recorded', async () => {
      const { report, pathologist } = createFixtureReport();
      const text = extractPdfAsciiText(
        await service.generatePdf({ report, lab: createFixtureLab(), pathologist, publicReportUrl: url, compress: false }),
      );
      expect(text).not.toContain('NABL');
      expect(text).not.toContain('ISO 15189');
    });

    it('prints no invented signatory or qualification when none is recorded', async () => {
      const { report } = createFixtureReport();
      const text = extractPdfAsciiText(
        await service.generatePdf({ report, lab: createFixtureLab(), pathologist: null, publicReportUrl: url, compress: false }),
      );
      expect(text).not.toContain('Consultant Pathologist');
      expect(text).not.toContain('M.D. (Pathology), DCP');
    });

    it('prints the real signer name and omits a missing qualification', async () => {
      const { report, pathologist } = createFixtureReport();
      pathologist.fullName = 'Anita Sharma';
      pathologist.qualification = null;
      const text = extractPdfAsciiText(
        await service.generatePdf({ report, lab: createFixtureLab(), pathologist, publicReportUrl: url, compress: false }),
      );
      expect(text).toContain('Anita Sharma');
      expect(text).not.toContain('M.D.');
    });

    it("prints the signer's council registration number next to the qualification", async () => {
      const { report, pathologist } = createFixtureReport();
      pathologist.councilRegistrationNumber = 'DMC/R/12345';
      const text = extractPdfAsciiText(
        await service.generatePdf({ report, lab: createFixtureLab(), pathologist, publicReportUrl: url, compress: false }),
      );
      expect(text).toContain('Reg. No. DMC/R/12345');
    });

    it('labels a draft report as not yet verified', async () => {
      const { report, pathologist } = createFixtureReport();
      report.status = ReportStatusEnum.DRAFT;
      const text = extractPdfAsciiText(
        await service.generatePdf({ report, lab: createFixtureLab(), pathologist, publicReportUrl: url, compress: false }),
      );
      expect(text).toContain('DRAFT - Not yet verified');
      expect(text).not.toContain('Digitally Verified & Authorized');
    });

    it('omits contact details the lab has not entered instead of printing placeholders', async () => {
      const { report, pathologist } = createFixtureReport();
      const lab = createFixtureLab();
      lab.phoneNumbers = [];
      const text = extractPdfAsciiText(
        await service.generatePdf({ report, lab, pathologist, publicReportUrl: url, compress: false }),
      );
      expect(text).toContain('123 Civil Lines, New Delhi');
      expect(text).not.toContain('Helpdesk');
    });
  });
});
