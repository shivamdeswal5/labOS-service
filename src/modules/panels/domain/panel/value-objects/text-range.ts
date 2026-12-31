/** Different ways staff write "nothing found". */
const NOTHING_FOUND = new Set(['nil', 'negative', 'absent', 'none', 'none seen', 'not seen', 'non-reactive', '-', '0']);
const COUNT = /^(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?$/;
const PER_FIELD = /\s*\/\s*[hl]pf\b/g;

/**
 * Whether a typed result agrees with a text reference range such as "Nil / Negative", "Negative (Non-Reactive)"
 * or "0-5 /HPF". Anything it does not recognise counts as not matching, so it is flagged for a person to look at.
 */
export function matchesTextRange(rangeText: string, value: string): boolean {
  const normalize = (text: string) => text.toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  const withoutField = (text: string) => normalize(text).replace(PER_FIELD, '').trim();
  const isPerField = normalize(rangeText).search(PER_FIELD) >= 0;
  const [expected, actual] = [withoutField(rangeText), withoutField(value)];
  if (actual === expected) return true;

  const alternatives = expected.split(/[/()]/).map((part) => part.trim()).filter(Boolean);
  return alternatives.some((alternative) => {
    if (alternative === actual) return true;
    if (NOTHING_FOUND.has(alternative) && NOTHING_FOUND.has(actual)) return true;

    const limits = COUNT.exec(alternative);
    const counted = COUNT.exec(actual);
    if (!limits?.[2] || !counted) return false;
    const [low, high] = [Number(counted[1]), Number(counted[2] ?? counted[1])];
    // Fewer cells per field than the range is never abnormal; only the upper limit matters there.
    return low <= high && high <= Number(limits[2]) && (isPerField || low >= Number(limits[1]));
  });
}
