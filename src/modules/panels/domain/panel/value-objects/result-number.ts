/** Plain digits, or digits grouped with commas the Indian (1,50,000) or the international (150,000) way. */
const PLAIN_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
const GROUPED_NUMBER = /^[+-]?[1-9]\d{0,2}(?:,\d{2,3})*,\d{3}(?:\.\d*)?$/;

/**
 * The number in a typed result, or null when the whole text is not one number ("haemolysed", "<0.01", "1,5",
 * "1.5 lakh"). Never use parseFloat on a result: it reads "7,500" as 7, which turns a normal count critical.
 * labOS-app and labOS-service keep the same copy, so the screen and the signed report agree.
 */
export function parseResultNumber(text: string): number | null {
  const typed = text.trim();
  if (!PLAIN_NUMBER.test(typed) && !GROUPED_NUMBER.test(typed)) return null;
  return Number(typed.replaceAll(',', ''));
}
