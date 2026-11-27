export type StationeryType = 'PLAIN' | 'PREPRINTED_HEADER' | 'PREPRINTED_HEADER_AND_FOOTER';

export interface LabPrintSettingsInput {
  stationeryType?: string | null;
  headerMarginMm?: number | string | null;
  footerMarginMm?: number | string | null;
}

export interface PdfPrintLayout {
  stationeryType: StationeryType;
  headerMarginMm: number;
  footerMarginMm: number;
  suppressHeader: boolean;
  suppressFooterNote: boolean;
  contentTopY: number;
  footerY: number;
  pageBreakY: number;
}

export const PDF_LAYOUT_CONSTANTS = {
  ptPerMm: 2.83464567,
  a4HeightPt: 841.89,
  pageMarginPt: 40,
  standardFooterY: 720,
  standardPageBreakY: 700,
  signatureBlockHeightPt: 64,
  footerClearancePt: 22,
  minHeaderMm: 10,
  maxHeaderMm: 80,
  defaultHeaderMm: 48,
  minFooterMm: 10,
  maxFooterMm: 50,
  defaultFooterMm: 24,
  minBodyHeightPt: 180,
} as const;

function clampNumber(rawValue: number | string | null | undefined, min: number, max: number, fallback: number): number {
  const parsed = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(parsed) || rawValue === null || rawValue === undefined || rawValue === '') {
    return fallback;
  }
  return Math.min(max, Math.max(min, parsed));
}

function normalizeStationeryType(rawType: string | null | undefined): StationeryType {
  if (rawType === 'PREPRINTED_HEADER' || rawType === 'PREPRINTED_HEADER_AND_FOOTER') {
    return rawType;
  }
  return 'PLAIN';
}

export function resolvePdfPrintLayout(
  rawSettings?: Record<string, unknown> | LabPrintSettingsInput | null,
): PdfPrintLayout {
  const settings = (rawSettings ?? {}) as LabPrintSettingsInput;
  const stationeryType = normalizeStationeryType(settings.stationeryType);

  const headerMarginMm = clampNumber(
    settings.headerMarginMm,
    PDF_LAYOUT_CONSTANTS.minHeaderMm,
    PDF_LAYOUT_CONSTANTS.maxHeaderMm,
    PDF_LAYOUT_CONSTANTS.defaultHeaderMm,
  );
  const footerMarginMm = clampNumber(
    settings.footerMarginMm,
    PDF_LAYOUT_CONSTANTS.minFooterMm,
    PDF_LAYOUT_CONSTANTS.maxFooterMm,
    PDF_LAYOUT_CONSTANTS.defaultFooterMm,
  );

  const suppressHeader =
    stationeryType === 'PREPRINTED_HEADER' ||
    stationeryType === 'PREPRINTED_HEADER_AND_FOOTER';
  const suppressFooterNote = stationeryType === 'PREPRINTED_HEADER_AND_FOOTER';

  const contentTopY = suppressHeader
    ? Math.max(PDF_LAYOUT_CONSTANTS.pageMarginPt, Math.round(headerMarginMm * PDF_LAYOUT_CONSTANTS.ptPerMm))
    : PDF_LAYOUT_CONSTANTS.pageMarginPt;

  const computedPreprintedFooterY = Math.round(
    PDF_LAYOUT_CONSTANTS.a4HeightPt -
      footerMarginMm * PDF_LAYOUT_CONSTANTS.ptPerMm -
      PDF_LAYOUT_CONSTANTS.signatureBlockHeightPt,
  );

  const footerY = suppressFooterNote
    ? Math.min(
        PDF_LAYOUT_CONSTANTS.standardFooterY,
        Math.max(contentTopY + PDF_LAYOUT_CONSTANTS.minBodyHeightPt, computedPreprintedFooterY),
      )
    : PDF_LAYOUT_CONSTANTS.standardFooterY;

  const pageBreakY = suppressFooterNote
    ? footerY - PDF_LAYOUT_CONSTANTS.footerClearancePt
    : Math.min(PDF_LAYOUT_CONSTANTS.standardPageBreakY, footerY - PDF_LAYOUT_CONSTANTS.footerClearancePt);

  return {
    stationeryType,
    headerMarginMm,
    footerMarginMm,
    suppressHeader,
    suppressFooterNote,
    contentTopY,
    footerY,
    pageBreakY,
  };
}

export function ensurePdfPageSpace(
  doc: PDFKit.PDFDocument,
  currentY: number,
  requiredHeightPt: number,
  layout: PdfPrintLayout,
): number {
  if (currentY + requiredHeightPt > layout.pageBreakY) {
    doc.addPage();
    return layout.contentTopY;
  }
  return currentY;
}
