// The experiment's measure (docs/design/one-engine-many-schemas.md, part 5), as functions over what
// the reader reports. The checks and the command that prints the measure use the same ones, so the
// two cannot differ. Nothing here reads the engine's code: the shapes are its stated interface.
// Each judge gives a list of what is wrong, empty when nothing is; checks/judges.check.ts plants a
// fault for every one of them.

export interface Finding {
  cause: string;
  where: { page?: string; section?: string; question?: string; answer?: string; key?: string };
  what: string;
  toDo?: string;
  ruleText?: string;
}
export interface Reading {
  file: string;
  state: string;
  /** The dialect the report says it read the file as; missing until the reader says one. */
  dialect: string | undefined;
  held: Finding[];
  reported: Finding[];
}
export interface TableRow {
  key: string;
  class: string;
  reported: boolean;
  note: string;
  /** On a row of the O3 table whose key AMPATH's table has too, and differs: why it differs. */
  differs?: string;
}

/** The design's prediction. Not to be edited to fit what was built. */
export const PREDICTED = { open: 4, heldAtMost: 12, ampath: [8, 83, 34] } as const;
export const COOKBOOK = 'form-engine-cookbook-core_demo.json';
/** H10 is a concept the dictionary lacks: a matter of dictionaries, not of schema. */
export const isSchemaCause = (finding: Finding): boolean => finding.cause !== 'H10';
export const isOpen = (reading: Reading): boolean => reading.state.startsWith('would open whole');

const placeOf = (f: Finding): string =>
  [f.where.question ?? f.where.section ?? f.where.page ?? '(the form)', f.where.key ?? '(no key)']
    .filter(Boolean)
    .join(', ');
export const say = (file: string, f: Finding): string =>
  `${file}: ${f.cause}, ${placeOf(f)}: ${f.what}`;

export function heldByCause(readings: Reading[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const reading of readings)
    for (const f of reading.held) out[f.cause] = (out[f.cause] ?? 0) + 1;
  return Object.fromEntries(Object.entries(out).sort());
}

/** Four of the five open whole, and the one that does not is the cookbook. */
export function judgeOpen(readings: Reading[]): string[] {
  const wrong: string[] = [];
  if (readings.length !== 5) wrong.push(`${String(readings.length)} forms read, not 5`);
  for (const reading of readings) {
    const shouldOpen = reading.file !== COOKBOOK;
    if (isOpen(reading) !== shouldOpen) wrong.push(`${reading.file}: ${reading.state}`);
  }
  return wrong;
}

/** Twelve or fewer entries held, and every one in the cookbook. */
export function judgeHeld(readings: Reading[]): string[] {
  const wrong: string[] = [];
  const held = readings.flatMap((r) => r.held.map((f) => ({ file: r.file, f })));
  if (held.length > PREDICTED.heldAtMost)
    wrong.push(`${String(held.length)} entries held, not ${String(PREDICTED.heldAtMost)} or fewer`);
  for (const { file, f } of held) if (file !== COOKBOOK) wrong.push(say(file, f));
  return wrong;
}

/** The last word of a key's place: `behaviours` of `pages.sections.questions.behaviours`. */
const lastOf = (key: string): string => key.split('.').at(-1) ?? key;
export const saysNotCarried = (f: Finding): boolean => /\bnot carried\b/i.test(f.what);

/** Every held entry says "not carried", names its key, and quotes the key or the value refused. */
export function judgeNamed(readings: Reading[]): string[] {
  const wrong: string[] = [];
  for (const reading of readings)
    for (const f of reading.held) {
      const key = f.where.key;
      const quoted = [...f.what.matchAll(/["`]([^"`]+)["`]/g)].map((m) => m[1] ?? '');
      if (!saysNotCarried(f) || key === undefined || quoted.length === 0)
        wrong.push(say(reading.file, f));
    }
  return wrong;
}

export type Feature = 'the widget' | 'the content switcher' | 'intents';
export const FEATURES: readonly Feature[] = ['the widget', 'the content switcher', 'intents'];
/** Which of the design's three features an entry belongs to, if any. */
export function featureOf(f: Finding, drawing: Record<string, string>): Feature | null {
  if (['behaviours', 'availableIntents'].includes(lastOf(f.where.key ?? ''))) return 'intents';
  const drawn = drawing[f.where.question ?? ''];
  if (drawn === 'extension-widget') return 'the widget';
  if (drawn === 'content-switcher') return 'the content switcher';
  return null;
}
/** Every held entry is one of the three features, and each of the three is told in the cookbook. */
export function judgeFeatures(readings: Reading[], drawing: Record<string, string>): string[] {
  const wrong: string[] = [];
  for (const reading of readings)
    for (const f of reading.held)
      if (featureOf(f, drawing) === null) wrong.push(say(reading.file, f));
  const cookbook = readings.find((one) => one.file === COOKBOOK);
  const told = [...(cookbook?.held ?? []), ...(cookbook?.reported ?? [])].filter(saysNotCarried);
  for (const feature of FEATURES)
    if (!told.some((f) => featureOf(f, drawing) === feature))
      wrong.push(`${COOKBOOK}: ${feature} is nowhere said to be "not carried"`);
  return wrong;
}

export const CLASSES = ['actedOn', 'notActedOn', 'notCarried'];
/**
 * Every key the five forms hold has a row with a class and a reason. A key inside one that is not
 * acted on or not carried goes with it.
 */
export function judgeClassed(keys: string[], table: readonly TableRow[]): string[] {
  const rows = new Map(table.map((row) => [row.key, row]));
  const wrong: string[] = [];
  if (rows.size !== table.length) wrong.push('a key has two rows');
  for (const key of keys) {
    const parts = key.split('.');
    const above = parts.slice(1).map((_, i) => parts.slice(0, i + 1).join('.'));
    const inside = above.some((one) =>
      ['notActedOn', 'notCarried'].includes(rows.get(one)?.class ?? ''),
    );
    const row = rows.get(key);
    if (row === undefined) {
      if (!inside) wrong.push(`${key}: no row`);
    } else if (!CLASSES.includes(row.class)) wrong.push(`${key}: classed "${row.class}"`);
    else if (row.note.trim() === '') wrong.push(`${key}: no reason`);
  }
  return wrong;
}
/** A key in both tables is the same row in both, unless the O3 row says why it differs. */
export function judgeShared(ampath: readonly TableRow[], o3: readonly TableRow[]): string[] {
  const theirs = new Map(ampath.map((row) => [row.key, row]));
  const wrong: string[] = [];
  let shared = 0;
  for (const row of o3) {
    const other = theirs.get(row.key);
    if (other === undefined || (row.differs ?? '').trim() !== '') continue;
    shared += 1;
    for (const field of ['class', 'reported', 'note'] as const)
      if (row[field] !== other[field])
        wrong.push(
          `${row.key}: ${field} is ${String(row[field])}, and ${String(other[field])} in AMPATH's`,
        );
  }
  if (shared === 0) wrong.push('the tables share no row');
  return wrong;
}

/** AMPATH's findings as kept in ampath-findings.json: each form's state, then cause and digest. */
export type Kept = Record<string, { state: string; held: string[]; reported: string[] }>;
export function judgeUnmoved(kept: Kept, now: Kept): string[] {
  const wrong: string[] = [];
  for (const file of new Set([...Object.keys(kept), ...Object.keys(now)])) {
    const before = kept[file];
    const after = now[file];
    if (before === undefined || after === undefined) {
      wrong.push(`${file}: ${before ? 'no longer read' : 'not among those kept'}`);
      continue;
    }
    if (before.state !== after.state) wrong.push(`${file}: "${before.state}" is "${after.state}"`);
    for (const list of ['held', 'reported'] as const) {
      const left = [...after[list]];
      for (const one of before[list]) {
        const at = left.indexOf(one);
        if (at < 0) wrong.push(`${file}: ${list}, gone: ${one}`);
        else left.splice(at, 1);
      }
      for (const one of left) wrong.push(`${file}: ${list}, new: ${one}`);
    }
  }
  return wrong;
}
