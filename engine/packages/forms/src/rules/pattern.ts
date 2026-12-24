// A pattern written out in a rule, parsed into a closed list and matched by the engine's own code
// (specs/o4-forms-s9-amendment.md, S9-Hb to He). The list: a character; an escaped character; a
// set in square brackets, with ranges; `^` at the start and `$` at the end; the counts `?`, `*`,
// `+`, `{n}` and `{n,m}`. No flag. Anything else is named, and holds the form. The language's own
// matcher is never used. Pure.

interface Step {
  /** Ranges of code units, each with both ends in it. */
  ranges: readonly (readonly [number, number])[];
  /** May be passed over. */
  optional: boolean;
  /** May be met again and again. */
  repeats: boolean;
}

export type Pattern =
  { ok: true; fromStart: boolean; toEnd: boolean; steps: Step[] } | { ok: false; part: string };

/** A pattern is at most this many steps once its counts are written out. */
const MOST_STEPS = 1000;

const LETTER_OR_DIGIT = /^[0-9A-Za-z]$/;

export function parsePattern(source: string, flags: string): Pattern {
  if (flags !== '') return { ok: false, part: flags };
  const steps: Step[] = [];
  let at = 0;
  const fromStart = source.startsWith('^');
  if (fromStart) at = 1;
  let toEnd = false;
  while (at < source.length) {
    const mark = source.charAt(at);
    let ranges: (readonly [number, number])[];
    const one = (code: number): (readonly [number, number])[] => [[code, code]];
    if (mark === '$' && at === source.length - 1) {
      toEnd = true;
      break;
    } else if (mark === '\\') {
      const next = source.charAt(at + 1);
      if (next === '' || LETTER_OR_DIGIT.test(next)) return { ok: false, part: `\\${next}` };
      ranges = one(next.charCodeAt(0));
      at += 2;
    } else if (mark === '[') {
      const set = readSet(source, at + 1);
      if (!set.ok) return set;
      ranges = set.ranges;
      at = set.next;
    } else if (mark === '(') {
      return { ok: false, part: /^\((\?(<[=!]|[=!:<])?)?/.exec(source.slice(at))?.[0] ?? '(' };
    } else if ('|).^$*+?{'.includes(mark)) {
      return { ok: false, part: mark };
    } else {
      ranges = one(mark.charCodeAt(0));
      at += 1;
    }
    let least = 1;
    let most = 1;
    const count = /^(?:[?*+]|\{(\d+)(,(\d*))?\})/.exec(source.slice(at));
    if (count) {
      const [written, low, comma, high] = count;
      if (written === '?') least = 0;
      else if (written === '*') [least, most] = [0, Infinity];
      else if (written === '+') most = Infinity;
      else if (comma !== undefined && high === '') return { ok: false, part: written };
      else {
        least = Number(low);
        most = high === undefined ? least : Number(high);
        if (most > MOST_STEPS) return { ok: false, part: written };
      }
      at += written.length;
      // A second count is a lazy or a doubled one.
      const second = source.charAt(at);
      if (second !== '' && '?*+{'.includes(second)) return { ok: false, part: second };
    }
    for (let n = 0; n < least; n += 1) steps.push({ ranges, optional: false, repeats: false });
    if (most === Infinity) steps.push({ ranges, optional: true, repeats: true });
    else
      for (let n = least; n < most; n += 1) steps.push({ ranges, optional: true, repeats: false });
    if (steps.length > MOST_STEPS) return { ok: false, part: count?.[0] ?? mark };
  }
  return { ok: true, fromStart, toEnd, steps };
}

/** A set in square brackets, from just after its `[`. */
function readSet(
  source: string,
  from: number,
): { ok: true; ranges: [number, number][]; next: number } | { ok: false; part: string } {
  if (source.charAt(from) === '^') return { ok: false, part: '[^' };
  const ranges: [number, number][] = [];
  let at = from;
  const character = (): number | { part: string } => {
    const mark = source.charAt(at);
    if (mark !== '\\') {
      at += 1;
      return mark.charCodeAt(0);
    }
    const next = source.charAt(at + 1);
    if (next === '' || LETTER_OR_DIGIT.test(next)) return { part: `\\${next}` };
    at += 2;
    return next.charCodeAt(0);
  };
  while (at < source.length && source.charAt(at) !== ']') {
    const low = character();
    if (typeof low !== 'number') return { ok: false, ...low };
    let high: number | { part: string } = low;
    if (source.charAt(at) === '-' && at + 1 < source.length && source.charAt(at + 1) !== ']') {
      at += 1;
      high = character();
      if (typeof high !== 'number') return { ok: false, ...high };
    }
    ranges.push([low, high]);
  }
  return at < source.length ? { ok: true, ranges, next: at + 1 } : { ok: false, part: '[' };
}

/**
 * Whether the text holds the pattern. Every place the pattern could be at is carried along
 * together, so the time grows with the text's length times the pattern's, and no faster.
 */
export function matchesPattern(pattern: Extract<Pattern, { ok: true }>, text: string): boolean {
  const { steps, fromStart, toEnd } = pattern;
  const done = steps.length;
  // A place is the step to be met next; `done` is the whole pattern met.
  const reach = (places: Uint8Array, place: number): void => {
    for (let n = place; places[n] !== 1; n += 1) {
      places[n] = 1;
      if (steps[n]?.optional !== true) return;
    }
  };
  let now = new Uint8Array(done + 1);
  let next = new Uint8Array(done + 1);
  reach(now, 0);
  for (let index = 0; index < text.length; index += 1) {
    if (!toEnd && now[done] === 1) return true;
    const code = text.charCodeAt(index);
    next.fill(0);
    for (let place = 0; place < done; place += 1) {
      const step = steps[place] as Step;
      if (now[place] !== 1) continue;
      if (!step.ranges.some(([low, high]) => code >= low && code <= high)) continue;
      reach(next, place + 1);
      if (step.repeats) reach(next, place);
    }
    if (!fromStart) reach(next, 0);
    [now, next] = [next, now];
  }
  return now[done] === 1;
}
