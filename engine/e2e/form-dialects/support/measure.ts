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

/**
 * The design's prediction. Not to be edited to fit what was built. AMPATH's census was 8, 83, 34 until
 * the hold for a group inside a group, which shuts six forms (8, 77, 40), and the hold for a date with
 * a time, which shuts two more: the project owner's answers of 27 Dec 2026
 * (docs/forms/nested-groups-finding.md, sections 8 and 9).
 */
export const PREDICTED = { open: 3, heldAtMost: 12, ampath: [8, 75, 42] } as const;
export const COOKBOOK = 'form-engine-cookbook-core_demo.json';
export const MENTAL_HEALTH = 'mental_health_assessment_form-core_demo.json';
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

/** Three of the five open whole; the two that do not are the cookbook and the mental health form. */
export function judgeOpen(readings: Reading[]): string[] {
  const wrong: string[] = [];
  if (readings.length !== 5) wrong.push(`${String(readings.length)} forms read, not 5`);
  for (const reading of readings) {
    const shouldOpen = reading.file !== COOKBOOK && reading.file !== MENTAL_HEALTH;
    if (isOpen(reading) !== shouldOpen) wrong.push(`${reading.file}: ${reading.state}`);
  }
  return wrong;
}

/** The two scores of the mental health form whose rules call a helper that is on no list here. */
const SCORES = ['phq2Score', 'phq9TotalScore'];
/**
 * Twelve or fewer entries held in the cookbook; in the mental health form exactly two, the rules of
 * its two scores; in any other form none.
 */
export function judgeHeld(readings: Reading[]): string[] {
  const wrong: string[] = [];
  for (const { file, held } of readings) {
    if (file === COOKBOOK) {
      if (held.length > PREDICTED.heldAtMost)
        wrong.push(
          `${file}: ${String(held.length)} entries held, not ${String(PREDICTED.heldAtMost)} or fewer`,
        );
    } else if (file === MENTAL_HEALTH) {
      const isScore = (f: Finding, id: string): boolean =>
        f.cause === 'H4' && f.where.question === id;
      for (const id of SCORES) {
        const n = held.filter((f) => isScore(f, id)).length;
        if (n !== 1) wrong.push(`${file}: ${String(n)} entries held for the rule of ${id}, not 1`);
      }
      for (const f of held) if (!SCORES.some((id) => isScore(f, id))) wrong.push(say(file, f));
    } else for (const f of held) wrong.push(say(file, f));
  }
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

/** The six features that may hold the cookbook (docs/one-engine/experiment-rulings.md, ruling 4). */
export const FEATURES = [
  'the widget',
  'the content switcher',
  'the patient identifier',
  "the programme's meta",
  'the post-submission action',
  'the comment on an answer',
] as const;
export type Feature = (typeof FEATURES)[number] | 'intents' | 'the helper not on the list';
/** Which feature an entry belongs to, if any, by the key or the value it names. */
export function featureOf(f: Finding, drawing: Record<string, string>): Feature | null {
  const key = f.where.key ?? '';
  const last = lastOf(key);
  const names = (value: string): boolean =>
    f.what.includes(`"${value}"`) || f.what.includes(`\`${value}\``);
  const drawn = (kind: string): boolean => drawing[f.where.question ?? ''] === kind;
  const isKind = (kind: string): boolean => last === 'rendering' && names(kind) && drawn(kind);
  if (key.split('.').some((one) => ['behaviours', 'availableIntents'].includes(one)))
    return 'intents';
  if (isKind('extension-widget')) return 'the widget';
  if (['extensionId', 'extensionSlotName'].includes(last) && drawn('extension-widget'))
    return 'the widget';
  if (isKind('content-switcher')) return 'the content switcher';
  if (last === 'identifierType' || (last === 'type' && names('patientIdentifier')))
    return 'the patient identifier';
  if (key === 'meta') return "the programme's meta";
  if (key === 'postSubmissionActions') return 'the post-submission action';
  if (last === 'showComment') return 'the comment on an answer';
  if (f.cause === 'H4' && /["`]calcPHQ9Score\b/.test(f.what)) return 'the helper not on the list';
  return null;
}
/**
 * Every held entry is one of the six features, in the cookbook, or the helper not on the list, in
 * the mental health form; so an entry held for intents is wrong anywhere. In the cookbook each of
 * the six is told by a held entry, and intents by a reported one.
 */
export function judgeFeatures(readings: Reading[], drawing: Record<string, string>): string[] {
  const wrong: string[] = [];
  const mayHold: Record<string, readonly (Feature | null)[]> = {
    [COOKBOOK]: FEATURES,
    [MENTAL_HEALTH]: ['the helper not on the list'],
  };
  for (const { file, held } of readings)
    for (const f of held)
      if (!(mayHold[file] ?? []).includes(featureOf(f, drawing))) wrong.push(say(file, f));
  const cookbook = readings.find((one) => one.file === COOKBOOK);
  const isTold = (list: Finding[] | undefined, feature: Feature): boolean =>
    (list ?? []).some((f) => saysNotCarried(f) && featureOf(f, drawing) === feature);
  for (const feature of FEATURES)
    if (!isTold(cookbook?.held, feature))
      wrong.push(`${COOKBOOK}: no held entry says that ${feature} is "not carried"`);
  if (!isTold(cookbook?.reported, 'intents'))
    wrong.push(`${COOKBOOK}: no reported entry says that intents are "not carried"`);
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
