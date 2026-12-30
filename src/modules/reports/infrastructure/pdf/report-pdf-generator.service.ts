import { Injectable, Logger } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';
import type { PrintedParameter } from 'src/modules/reports/domain/report/printed-panel';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { ReportValue } from 'src/modules/reports/domain/report/report-value.entity';
import { Lab } from 'src/modules/labs/domain/lab/lab.entity';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { OutsourcedTest } from 'src/modules/referrals/domain/outsourced/outsourced-test.entity';
import { STORED_IMAGE_PATTERN } from 'src/modules/labs/domain/stored-image';
import { ReferringDoctor } from 'src/modules/referrals/domain/doctor/referring-doctor.entity';
import { NormalRange, RangeVerdictEnum, StructuredNormalRange } from 'src/modules/panels/domain/panel/value-objects/normal-range.value-object';
import { NormalRangeTypeEnum } from 'src/modules/panels/domain/panel/enums/normal-range-type.enum';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import {
  PDF_LAYOUT_CONSTANTS,
  ensurePdfPageSpace,
  resolvePdfPrintLayout,
} from './report-pdf-layout.helper';

/** Widths of the results table, in points. */
const COLUMN_WIDTHS = { param: 170, value: 75, flag: 68, unit: 60, range: 134 };

/** The logo beside the lab's name, in points. */
const LOGO_SIZE = 44;

/** A stored image as bytes. Anything else, such as a web address, is not printed. */
const toImageBuffer = (image: string | null | undefined): Buffer | null =>
  image && STORED_IMAGE_PATTERN.test(image) ? Buffer.from(image.split(',')[1], 'base64') : null;

/** The words printed beside a result: the same as on the screen. */
const FLAG_LABELS: Record<RangeVerdictEnum, string> = {
  [RangeVerdictEnum.NORMAL]: 'Normal',
  [RangeVerdictEnum.LOW]: 'LOW',
  [RangeVerdictEnum.HIGH]: 'HIGH',
  [RangeVerdictEnum.CRITICAL_LOW]: 'CRITICAL LOW',
  [RangeVerdictEnum.CRITICAL_HIGH]: 'CRITICAL HIGH',
  [RangeVerdictEnum.ABNORMAL]: 'ABNORMAL',
  [RangeVerdictEnum.NOT_CHECKED]: '-',
};
const MIN_ROW_HEIGHT = 16;

export interface GenerateReportPdfOptions {
  report: Report;
  lab: Lab;
  pathologist?: Profile | null;
  referringDoctor?: ReferringDoctor | null;
  /** Tests done by a referral laboratory for this report. */
  outsourcedTests?: OutsourcedTest[];
  /** Patient-facing link encoded in the QR code; build it with buildPublicReportUrl(). */
  publicReportUrl: string;
  /** Prints the patient's phone number. Off by default: never turn it on for a public (share link) PDF. */
  includePatientPhone?: boolean;
  compress?: boolean;
}

@Injectable()
export class ReportPdfGeneratorService {
  private readonly logger = new Logger(ReportPdfGeneratorService.name);

  async generatePdf(options: GenerateReportPdfOptions): Promise<Buffer> {
    const { report, lab, pathologist, referringDoctor, outsourcedTests = [], publicReportUrl, includePatientPhone = false, compress = true } = options;
    // A PDF is read on a screen, so it always carries the lab's own header and footer. Leaving them out for pre-printed
    // paper is only for the Print button; a patient must never receive a report without the lab's name.
    const layout = resolvePdfPrintLayout(null);

    const verifyUrl = publicReportUrl;

    const qrBuffer = await QRCode.toBuffer(verifyUrl, {
      width: 55,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });

    return new Promise<Buffer>((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: {
            top: layout.contentTopY,
            bottom: 24,
            left: PDF_LAYOUT_CONSTANTS.pageMarginPt,
            right: PDF_LAYOUT_CONSTANTS.pageMarginPt,
          },
          bufferPages: true,
          compress,
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const accentColor = lab.accentColor || '#1e3a8a';
        const primaryDark = '#0f172a';
        const textMuted = '#64748b';
        const borderColor = '#cbd5e1';

        let cursorY = layout.contentTopY;

        if (!layout.suppressHeader) {
          // 1. Top Decorative Header Bar
          doc.rect(40, 40, 515, 4).fill(accentColor);

          // 2. Lab Header Details
          cursorY = 52;
          const logo = toImageBuffer(lab.logoUrl);
          if (logo) doc.image(logo, 40, 52, { fit: [LOGO_SIZE, LOGO_SIZE] });
          const textX = logo ? 40 + LOGO_SIZE + 12 : 40;
          const textOptions = { width: 555 - textX };
          doc
            .font('Helvetica-Bold')
            .fontSize(18)
            .fillColor(accentColor)
            .text(lab.name || 'DIAGNOSTIC PATHOLOGY LABORATORY', textX, cursorY, textOptions);

          cursorY = doc.y + 2;

          if (lab.tagline) {
            doc
              .font('Helvetica-Oblique')
              .fontSize(9)
              .fillColor(textMuted)
              .text(lab.tagline, textX, cursorY, textOptions);
            cursorY = doc.y + 2;
          }

          // Print only what the lab actually entered; never placeholder contact details.
          const contactLine = [
            lab.address,
            lab.phoneNumbers.length > 0 ? `Phone: ${lab.phoneNumbers.join(', ')}` : null,
          ]
            .filter((part): part is string => Boolean(part && part.trim()))
            .join(' | ');

          doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor(primaryDark)
            .text(contactLine, textX, cursorY, textOptions);

          // No accreditation line: LabOS does not record a lab's NABL status, so it must not claim one.
          cursorY = Math.max(doc.y, logo ? 52 + LOGO_SIZE : 0) + 6;

          // Divider Line
          doc
            .strokeColor(borderColor)
            .lineWidth(0.75)
            .moveTo(40, cursorY)
            .lineTo(555, cursorY)
            .stroke();

          cursorY += 8;
        }

        // 3. Patient Demographic & Clinical Order Box
        const patient = report.printedPatient();
        const patientBoxY = cursorY;
        const patientBoxHeight = 68;

        doc
          .roundedRect(40, patientBoxY, 515, patientBoxHeight, 3)
          .fillAndStroke('#f8fafc', borderColor);

        const col1X = 50;
        const col2X = 310;
        let pRowY = patientBoxY + 7;

        // Patient Details (Left Column)
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor(primaryDark);
        doc.text('Patient Name: ', col1X, pRowY, { continued: true });
        doc.font('Helvetica').text(patient.name);

        pRowY += 14;
        doc.font('Helvetica-Bold').text('Age / Gender: ', col1X, pRowY, { continued: true });
        const sexText = patient.sex === SexEnum.MALE ? 'Male' : patient.sex === SexEnum.FEMALE ? 'Female' : 'Other';
        doc.font('Helvetica').text(`${patient.age?.label ?? 'Not recorded'} / ${sexText}`);

        pRowY += 14;
        doc.font('Helvetica-Bold').text('Patient ID / UHID: ', col1X, pRowY, { continued: true });
        doc.font('Helvetica').text(patient.patientNumber);

        pRowY += 14;
        doc.font('Helvetica-Bold').text('Ref By Doctor: ', col1X, pRowY, { continued: true });
        doc
          .font('Helvetica')
          .text(referringDoctor?.name || 'Self / Direct Walk-in');

        // Accession Details (Right Column)
        pRowY = patientBoxY + 7;
        doc.font('Helvetica-Bold').text('Report Accession No: ', col2X, pRowY, { continued: true });
        doc.font('Helvetica').text(report.reportNumber);

        pRowY += 14;
        doc.font('Helvetica-Bold').text('Sample Collected: ', col2X, pRowY, { continued: true });
        const collectedDateStr = report.sampleCollectedAt
          ? new Date(report.sampleCollectedAt).toLocaleString('en-IN')
          : 'Not recorded';
        doc.font('Helvetica').text(collectedDateStr);

        pRowY += 14;
        doc.font('Helvetica-Bold').text('Report Finalized: ', col2X, pRowY, { continued: true });
        const finalizedDateStr = report.finalizedAt
          ? new Date(report.finalizedAt).toLocaleString('en-IN')
          : 'Not signed yet';
        doc.font('Helvetica').text(finalizedDateStr);

        if (includePatientPhone) {
          pRowY += 14;
          doc.font('Helvetica-Bold').text('Contact: ', col2X, pRowY, { continued: true });
          doc.font('Helvetica').text(report.patient?.phone || 'N/A');
        }

        cursorY = patientBoxY + patientBoxHeight + 12;

        // 4. Test Results Table Header
        const tableHeaderY = cursorY;

        doc.rect(40, tableHeaderY, 515, 18).fill('#1e293b');

        doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#ffffff');
        let hX = 48;
        doc.text('TEST / PARAMETER', hX, tableHeaderY + 5);
        hX += COLUMN_WIDTHS.param;
        doc.text('VALUE', hX, tableHeaderY + 5, { width: COLUMN_WIDTHS.value, align: 'center' });
        hX += COLUMN_WIDTHS.value;
        doc.text('FLAG', hX, tableHeaderY + 5, { width: COLUMN_WIDTHS.flag, align: 'center' });
        hX += COLUMN_WIDTHS.flag;
        doc.text('UNITS', hX, tableHeaderY + 5, { width: COLUMN_WIDTHS.unit, align: 'center' });
        hX += COLUMN_WIDTHS.unit;
        doc.text('REFERENCE INTERVAL', hX, tableHeaderY + 5);

        cursorY = tableHeaderY + 22;

        // 5. Render Test Panels and Parameter Rows
        const panels = report.printedPanels();
        const values = report.values || [];
        const valueOf = new Map(values.map((value) => [value.parameterId, value]));

        // If report has panels, iterate by panel
        if (panels.length > 0) {
          for (const panel of panels) {
            cursorY = ensurePdfPageSpace(doc, cursorY, 34, layout);
            // Panel Header Banner
            doc.rect(40, cursorY, 515, 14).fill('#e2e8f0');
            doc
              .font('Helvetica-Bold')
              .fontSize(8)
              .fillColor('#0f172a')
              .text(
                `${panel.category?.toUpperCase() || 'DIAGNOSTIC'} - ${panel.name.toUpperCase()}`,
                48,
                cursorY + 3,
              );

            cursorY += 18;

            // Every ordered test is printed, also one without a result, so nothing goes missing unnoticed.
            for (const parameter of panel.sections.flatMap((section) => section.parameters)) {
              cursorY = this.drawResultRow(doc, cursorY, layout, parameter, valueOf.get(parameter.id), patient.sex);
            }

            cursorY += 6;
          }
        } else {
          // Fallback if no panels joined
          for (const val of values) {
            cursorY = this.drawResultRow(doc, cursorY, layout, val.parameter, val, patient.sex);
          }
        }

        // 6. Clinical Remarks Box (if any)
        if (report.remarks) {
          cursorY += 6;
          cursorY = ensurePdfPageSpace(doc, cursorY, 42, layout);
          doc
            .roundedRect(40, cursorY, 515, 34, 3)
            .fillAndStroke('#fffbeb', '#fde68a');

          doc
            .font('Helvetica-Bold')
            .fontSize(7.5)
            .fillColor('#92400e')
            .text('PATHOLOGIST CLINICAL REMARKS / IMPRESSION:', 48, cursorY + 5);

          doc
            .font('Helvetica')
            .fontSize(7.5)
            .fillColor('#78350f')
            .text(report.remarks, 48, cursorY + 16, { width: 500 });

          cursorY += 42;
        }

        if (outsourcedTests.length > 0) {
          cursorY = this.drawOutsourcedTests(doc, outsourcedTests, cursorY, layout);
        }

        // 7. Footer & Verification Section (Respects pre-printed footer margin when active)
        const footerY = layout.footerY;

        // Horizontal Footer Rule
        doc
          .strokeColor(borderColor)
          .lineWidth(0.75)
          .moveTo(40, footerY)
          .lineTo(555, footerY)
          .stroke();

        // Render Pre-generated QR Code for online verification
        doc.image(qrBuffer, 45, footerY + 8, { width: 52, height: 52 });

        doc
          .font('Helvetica-Bold')
          .fontSize(6.5)
          .fillColor(primaryDark)
          .text('AUTHENTICITY QR CODE', 105, footerY + 12);

        doc
          .font('Helvetica')
          .fontSize(6)
          .fillColor(textMuted)
          .text('Scan with smartphone to verify original signed report online.', 105, footerY + 22, {
            width: 170,
          });

        doc
          .font('Helvetica')
          .fontSize(5.5)
          .fillColor(textMuted)
          .text(`Ref: ${report.reportNumber}`, 105, footerY + 38);

        // Sign-off (right-aligned). Print only real data: a medical report must never show an
        // invented signatory or qualification, and only a finalized report is "verified".
        const signX = 360;
        if (pathologist) {
          const signature = toImageBuffer(pathologist.signatureUrl);
          if (signature && report.status === ReportStatusEnum.FINALIZED) {
            doc.image(signature, signX + 90, footerY - 12, { fit: [100, 24], align: 'right' });
          }

          doc
            .font('Helvetica-Bold')
            .fontSize(8.5)
            .fillColor(primaryDark)
            .text(pathologist.fullName, signX, footerY + 14, { width: 190, align: 'right' });

          // The registration number is what identifies a registered medical practitioner as the signer.
          const credentials = [
            pathologist.qualification,
            pathologist.councilRegistrationNumber ? `Reg. No. ${pathologist.councilRegistrationNumber}` : null,
          ]
            .filter(Boolean)
            .join(' · ');
          if (credentials) {
            doc
              .font('Helvetica')
              .fontSize(7)
              .fillColor(textMuted)
              .text(credentials, signX, footerY + 26, { width: 190, align: 'right' });
          }
        }

        const isFinalized = report.status === ReportStatusEnum.FINALIZED;
        doc
          .font('Helvetica-Oblique')
          .fontSize(6.5)
          .fillColor(isFinalized ? '#047857' : '#b45309')
          .text(isFinalized ? 'Digitally Verified & Authorized' : 'DRAFT - Not yet verified', signX, footerY + 37, {
            width: 190,
            align: 'right',
          });

        if (!layout.suppressFooterNote) {
          // Bottom Disclaimer Bar (Suppressed when bottom stationery pad is pre-printed)
          doc
            .font('Helvetica')
            .fontSize(5.5)
            .fillColor(textMuted)
            .text(
              lab.footerNote ||
                'Medical diagnostic report for clinical correlation. Not valid for medico-legal purposes.',
              40,
              800,
              { width: 515, align: 'center' },
            );
        }

        doc.end();
      } catch (error) {
        this.logger.error('Failed to generate diagnostic report PDF', error);
        reject(error);
      }
    });
  }

  /** Results from another laboratory are attributed to it: the signer of this report did not perform them. */
  private drawOutsourcedTests(
    doc: PDFKit.PDFDocument,
    tests: OutsourcedTest[],
    startY: number,
    layout: ReturnType<typeof resolvePdfPrintLayout>,
  ): number {
    const textWidth = 499;
    let y = ensurePdfPageSpace(doc, startY + 8, 50, layout);
    doc.rect(40, y, 515, 14).fill('#e2e8f0');
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#0f172a').text('TESTS PERFORMED BY A REFERRAL LABORATORY', 48, y + 3);
    y += 20;

    for (const test of tests) {
      const received = test.receivedAt ? `, received ${new Date(test.receivedAt).toLocaleDateString('en-IN')}` : '';
      const title = `${test.testName} (performed by ${test.referenceLabName}${received})`;
      const result = test.resultSummary ?? 'Result pending';
      doc.font('Helvetica-Bold').fontSize(8);
      const titleHeight = doc.heightOfString(title, { width: textWidth });
      doc.font('Helvetica').fontSize(8);
      const resultHeight = doc.heightOfString(result, { width: textWidth });

      y = ensurePdfPageSpace(doc, y, titleHeight + resultHeight + 10, layout);
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#0f172a').text(title, 48, y, { width: textWidth });
      doc.font('Helvetica').text(result, 48, y + titleHeight + 2, { width: textWidth });
      y += titleHeight + resultHeight + 10;
    }
    return y;
  }

  /** Draws one test (name, result, flag, unit, range) and returns where the next row starts. No result shows as "-". */
  private drawResultRow(
    doc: PDFKit.PDFDocument,
    startY: number,
    layout: ReturnType<typeof resolvePdfPrintLayout>,
    parameter: PrintedParameter,
    result: ReportValue | undefined,
    sex: SexEnum | undefined,
  ): number {
    const value = result?.value?.trim() ?? '';
    // A signed report prints its signed range, so this is what the signer saw.
    const flag = FLAG_LABELS[NormalRange.evaluate(parameter.normalRange, value, sex)];
    const isAbnormal = NormalRange.isOutOfRange(parameter.normalRange, value, sex);
    const resultFont = isAbnormal ? 'Helvetica-Bold' : 'Helvetica';
    const cells = [
      { text: parameter.name, width: COLUMN_WIDTHS.param, font: resultFont, size: 8, color: isAbnormal ? '#b91c1c' : '#0f172a' },
      { text: value || '-', width: COLUMN_WIDTHS.value, font: resultFont, size: 8.5, color: isAbnormal ? '#dc2626' : '#0f172a', align: 'center' },
      { text: flag, width: COLUMN_WIDTHS.flag, font: resultFont, size: 7.5, color: isAbnormal ? '#dc2626' : '#64748b', align: 'center' },
      { text: parameter.unit || '-', width: COLUMN_WIDTHS.unit, font: 'Helvetica', size: 7.5, color: '#64748b', align: 'center' },
      { text: this.formatReferenceRange(parameter.normalRange, sex), width: COLUMN_WIDTHS.range, font: 'Helvetica', size: 7.5, color: '#64748b' },
    ] as const;

    // A long name or text result takes more lines; the row grows so that it never runs into the next one.
    const heights = cells.map(({ text, width, font, size }) => doc.font(font).fontSize(size).heightOfString(text, { width: width - 6 }));
    const rowHeight = Math.max(MIN_ROW_HEIGHT, ...heights.map((height) => height + 7));
    const y = ensurePdfPageSpace(doc, startY, rowHeight, layout);

    let x = 48;
    for (const { text, width, font, size, color, ...cell } of cells) {
      doc.font(font).fontSize(size).fillColor(color).text(text, x, y + 3, { width: width - 6, align: 'align' in cell ? cell.align : 'left' });
      x += width;
    }
    doc.strokeColor('#f1f5f9').lineWidth(0.5).moveTo(40, y + rowHeight).lineTo(555, y + rowHeight).stroke();
    return y + rowHeight;
  }

  private formatReferenceRange(
    normalRange: StructuredNormalRange | null | undefined,
    sex?: SexEnum,
  ): string {
    if (!normalRange) return '-';

    if (normalRange.type === NormalRangeTypeEnum.NUMERIC) {
      if (normalRange.min !== undefined && normalRange.max !== undefined) {
        return `${normalRange.min} - ${normalRange.max}`;
      }
      if (normalRange.min !== undefined) return `>= ${normalRange.min}`;
      if (normalRange.max !== undefined) return `<= ${normalRange.max}`;
      return '-';
    }

    if (normalRange.type === NormalRangeTypeEnum.GENDER_SPECIFIC) {
      if (sex === SexEnum.FEMALE && normalRange.female) {
        return `Female: ${normalRange.female.min} - ${normalRange.female.max}`;
      }
      if (sex === SexEnum.MALE && normalRange.male) {
        return `Male: ${normalRange.male.min} - ${normalRange.male.max}`;
      }
      const parts: string[] = [];
      if (normalRange.male) parts.push(`M: ${normalRange.male.min}-${normalRange.male.max}`);
      if (normalRange.female) parts.push(`F: ${normalRange.female.min}-${normalRange.female.max}`);
      return parts.join(', ') || '-';
    }

    if (normalRange.type === NormalRangeTypeEnum.TEXT) {
      return normalRange.text || '-';
    }

    return '-';
  }
}
