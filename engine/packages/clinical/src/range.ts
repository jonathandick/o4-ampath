// A value against its reference range (the design note, section 16; the
// amendment's scenario 5; the reference-range rows RR-2 to RR-7). Pure: the range is what the
// backend gave; this module has no range of its own.

/** A concept's reference range; a side the backend does not have is `null` or absent. */
export interface ReferenceRangeSides {
  lowNormal?: number | null;
  hiNormal?: number | null;
  lowCritical?: number | null;
  hiCritical?: number | null;
}

/** An alert: which range was left, and the range itself (either side may be absent). */
export interface RangeAlert {
  kind: 'normal' | 'critical';
  /** The range named: the normal one for `normal`, the critical one for `critical`. */
  low: number | null;
  high: number | null;
  /** The alert in words, naming the range. */
  message: string;
}

const isNumber = (side: number | null | undefined): side is number =>
  typeof side === 'number' && Number.isFinite(side);

function outside(value: number, low: number | null, high: number | null): boolean {
  return (low !== null && value < low) || (high !== null && value > high);
}

/** At or beyond a side: the critical alert begins at the limit itself (sprint 4, 21 Dec 2026). */
function atOrBeyond(value: number, low: number | null, high: number | null): boolean {
  return (low !== null && value <= low) || (high !== null && value >= high);
}

function rangeWords(low: number | null, high: number | null): string {
  if (low !== null && high !== null) return `${String(low)} to ${String(high)}`;
  if (low !== null) return `at least ${String(low)}`;
  if (high !== null) return `at most ${String(high)}`;
  return '';
}

/**
 * The alert for a value, or null. Critical first: at or beyond a critical limit is critical (the
 * limit itself is critical, as the server's own mark is), else outside the normal range is normal.
 * The normal range's ends are inside it (RR-3). A side with no value
 * is not checked, and one side alone is checked (RR-7). No range at all gives no alert (RR-2).
 */
export function rangeAlert(
  value: number,
  range: ReferenceRangeSides | null | undefined,
): RangeAlert | null {
  if (range === null || range === undefined || !Number.isFinite(value)) return null;
  const side = (n: number | null | undefined): number | null => (isNumber(n) ? n : null);
  const critical = { low: side(range.lowCritical), high: side(range.hiCritical) };
  if (atOrBeyond(value, critical.low, critical.high))
    return {
      kind: 'critical',
      ...critical,
      message: `Critical: at or outside ${rangeWords(critical.low, critical.high)}`,
    };
  const normal = { low: side(range.lowNormal), high: side(range.hiNormal) };
  if (outside(value, normal.low, normal.high))
    return {
      kind: 'normal',
      ...normal,
      message: `Outside the normal range, ${rangeWords(normal.low, normal.high)}`,
    };
  return null;
}

/** The mark a range gives a number, as the server names it in words. */
export type RangeMark = 'critically low' | 'low' | 'normal' | 'high' | 'critically high';

/** The mark of a value by a range: `rangeAlert`'s limits, with the side that was left. */
export function rangeMark(value: number, range: ReferenceRangeSides): RangeMark {
  const alert = rangeAlert(value, range);
  if (alert === null) return 'normal';
  const below = alert.low !== null && value <= alert.low;
  if (alert.kind === 'critical') return below ? 'critically low' : 'critically high';
  return below ? 'low' : 'high';
}
