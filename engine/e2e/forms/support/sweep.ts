// The sweep's own part (docs/forms/nested-groups-finding.md, at the top of the repository, section 7,
// "One sweep for the rest"): the fullest answer a question's kind allows, and whether what is planned
// is the whole of what was given. Written from that page; the engine's code was not read.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { afterAll, expect, test } from 'vitest';
import { isEmpty, type AskedState } from '../../forms-count/support/answer.js';
import { allQuestions, marks, readFile, type Question } from './forms.js';
import {
  isNamed,
  lostOf,
  notHeldFor,
  pathAt,
  placesOf,
  walk,
  type Fullest,
  type ReadResult,
  type Walked,
} from './nested.js';
import type { Value } from './state.js';

const DAY = '2026-12-21';
const DATES = ['date', 'datetime'];
const NUMBERS = ['number', 'decimal'];
const TEXTS = ['text', 'textarea'];

/** A number with two decimals, with one, inside the limits the form or its concept sets. */
function decimals(q: Question): number[] {
  const of = (v: unknown): number[] => (typeof v === 'number' ? [v] : []);
  const said = (q['dictionary'] ?? {}) as { low?: number; high?: number };
  const low = Math.max(...of(q.settings['min']), ...of(said.low), 0);
  const high = Math.min(...of(q.settings['max']), ...of(said.high), low + 40);
  const middle = Math.floor((low + high) / 2);
  return [middle + 0.25, middle + 0.5, low + 0.25, low + 0.5].filter((n) => n <= high);
}
/** The ticks of a list: all, then all but one, then the first two. */
function ticks(q: Question, asked: AskedState): Value[] {
  const shut = new Set([...(asked.greyed ?? []), ...(asked.notOffered ?? [])]);
  const all = [...new Set(q.answers.map((a) => a.concept))].filter((c) => !shut.has(c));
  if (all.length < 2) return [];
  return [all, ...all.map((_, i) => all.filter((_c, j) => j !== i)), all.slice(0, 2)];
}
export const fullestOf = (q: Question, asked: AskedState): Value[] => {
  if (q.kind === 'datetime') return [`${DAY}T10:35`];
  // A day that has been; where a form takes none but a day to come, one of those.
  if (q.kind === 'date') return [DAY, '2027-01-20'];
  if (q.kind === 'time') return ['09:05'];
  if (NUMBERS.includes(q.kind) && q.settings['numberChoices'] === undefined) return decimals(q);
  if (TEXTS.includes(q.kind)) return ['0071', '07.50'];
  if (q.valueType === 'codedList' || (q.kind === 'repeating' && q.answers.length > 0))
    return ticks(q, asked);
  return [];
};

/** Whether what is planned is what was given, whole, by the question's kind. */
export function isWhole(q: Question, given: Value, planned: unknown[]): boolean {
  const one = planned.length === 1 ? planned[0] : undefined;
  if (Array.isArray(given))
    return (
      planned.length === given.length &&
      [...given].sort().join() === planned.map(String).sort().join()
    );
  const text = String(given);
  if (DATES.includes(q.kind)) {
    // A day alone is sent as the day, or as its midnight: that is decided (the page, section 7).
    if (!text.includes('T')) return new RegExp(`^${text}(T00:00(:00(\\.0+)?)?(Z|[+-]00:?00)?)?$`).test(String(one)); // prettier-ignore
    // Which clock it is sent by is not decided (section 7): the time as given, or the same instant.
    return String(one).startsWith(text) || new Date(String(one)).getTime() === new Date(text).getTime(); // prettier-ignore
  }
  if (q.kind === 'time') return [text, `${text}:00`].includes(String(one));
  if (typeof given === 'number') return Number(one) === given && one !== '';
  return one === given;
}

const OTHER_WAYS = ['diagnosis', 'testOrder', 'personAttribute'];
export const FULLEST: Fullest = {
  saves: OTHER_WAYS,
  tries: fullestOf,
  differs: ({ model, q, state, answers, result, address, value }) => {
    const said = (planned: unknown): string =>
      `given ${JSON.stringify(value)}, planned ${JSON.stringify(planned)}`;
    if (!result.planned)
      return isNamed(model, result.stops, address)
        ? null
        : `Save is held, and no stop names it: ${JSON.stringify(result.stops).slice(0, 200)}`;
    const { plan } = result;
    if (OTHER_WAYS.includes(q.save)) {
      const planned =
        q.save === 'diagnosis'
          ? (plan.diagnoses ?? []).filter((d) => d.question === q.id).map((d) => d.concept)
          : q.save === 'testOrder'
            ? (plan.orders ?? []).filter((o) => o.question === q.id).map((o) => o.concept)
            : (plan.details ?? []).filter((d) => d.question === q.id).map((d) => d.value);
      return isWhole(q, value, planned) ? null : said(planned);
    }
    const places = placesOf(plan.observations, pathAt(address));
    const planned = places.map((p) => p.observation.value);
    if (planned.length === 0) return lostOf(model, result, address, value);
    if (!isWhole(q, value, planned)) return said(planned);
    const elsewhere = lostOf(model, result, address, value);
    if (elsewhere !== null && !elsewhere.includes('another value')) return elsewhere;
    // The answer's own date, where it is given one.
    const own = answers[`date_${address}`];
    const asksDate = state.questions.some((x) => x.address === `date_${address}` && x.shown);
    if (!asksDate || isEmpty(own)) return null;
    const dates = places.map((p) => (p.observation as { date?: string }).date);
    return dates.every((d) => String(d).startsWith(String(own)))
      ? null
      : `its own date: given ${JSON.stringify(own)}, planned ${JSON.stringify(dates)}`;
  },
};

/** The words of the second hold, as the page gives them to its builder (section 7, "The ruling"). */
export const TIME_WORDS = 'a date with a time is not built: the time would not be saved';
/** Null where a form is held for a date with a time and each such question is named; else why not. */
export function notHeldForTime(r: ReadResult): string | null {
  const held = r.report.held.filter((f) => f.what.includes(TIME_WORDS));
  if (held.length === 0) return `not held for a date with a time: ${JSON.stringify(r.report.held).slice(0, 300)}`; // prettier-ignore
  const timed = r.model ? allQuestions(r.model).filter((q) => q.kind === 'datetime') : [];
  const unnamed = timed.filter(
    (q) => !held.some((f) => [q.id, q.label.trim()].some((n) => n !== '' && JSON.stringify(f).includes(n))), // prettier-ignore
  );
  return unnamed.length === 0 ? null : `held, and does not name ${unnamed.map((q) => q.id).join(', ')}`; // prettier-ignore
}

// ---- The sweep over AMPATH's forms.

export interface SweepList {
  shut: string[];
  counted: string[];
  notShown: Record<string, Record<string, string>>;
}
const sweepFile = path.join(import.meta.dirname, '..', 'sweep.json');
export const sweepList = JSON.parse(readFileSync(sweepFile, 'utf8')) as SweepList;
const LIMITS = `The sweep's two limits. It finds what is cut between the state and the plan, not what the screen never lets a clinician enter: that needs the reader's table read beside the screen's, kind by kind, once. And it sees no server.`; // prettier-ignore
const slug = (file: string): string =>
  file.replace(/\.json$/i, '').replace(/^poc /i, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, ''); // prettier-ignore

/** One check for each form given that is not on the list of the shut, and one for those that are. */
export function sweepOver(what: string, files: string[]): void {
  const said: string[] = [];
  const gone = (file: string): Walked | null => {
    const r = readFile(file);
    if (r.report.held.length > 0 || !r.model) return null;
    const again = process.env['NESTED_SEARCH'] === '1';
    const known = Object.keys(sweepList.notShown[file] ?? {});
    const w = again ? walk(r.model, [], 300, FULLEST) : walk(r.model, known, 2000, FULLEST);
    if (w.notShown.length > 0)
      said.push(`  ${file}: ${w.notShown.map((x) => `${x.address} (${x.why})`).join('; ')}`);
    for (const g of w.given) {
      const how = `${g.kind}, ${g.full ? 'the fullest' : 'as it is'}${g.taken ? '' : ', refused by name'}${g.dated ? ', with its own date' : ''}`; // prettier-ignore
      tally.set(how, (tally.get(how) ?? 0) + 1);
    }
    return w;
  };
  const tally = new Map<string, number>();
  afterAll(() => {
    const counts = [...tally].sort().map(([how, n]) => `  ${String(n)} ${how}`);
    process.stderr.write(
      [`The sweep, ${what}. ${LIMITS}`, 'Given:', ...counts, 'NOT gone through:', ...said, ''].join('\n'), // prettier-ignore
    );
  });
  for (const file of files.filter((f) => !sweepList.shut.includes(f))) {
    const id = `sweep-${slug(file)}`;
    test(`${id}: ${file}: what is planned is the whole of what was given`, marks(id), () => {
      const w = gone(file);
      if (!w) {
        const r = readFile(file);
        const why = [notHeldFor(r), notHeldForTime(r)];
        expect(why.includes(null), `it does not open: ${why.join(' / ')}`).toBe(true);
        return;
      }
      expect(w.lost, 'given, and not in what is sent whole, and nothing says so').toEqual([]);
      expect(w.through.length, 'nothing was gone through').toBeGreaterThan(0);
      const listed = Object.keys(sweepList.notShown[file] ?? {});
      const missed = w.notShown.map((x) => x.address).filter((a) => !listed.includes(a));
      expect(missed, 'not shown by any answers tried, and not on sweep.json').toEqual([]);
    });
  }
  // The forms whose own check waits: what the page counts is set aside, and nothing else may be lost.
  for (const file of files.filter((f) => sweepList.counted.includes(f))) {
    const id = `sweep-outside-${slug(file)}`;
    test(`${id}: ${file}: nothing is lost but what the page counts`, marks(id), () => {
      const w = gone(file);
      const timed = (w?.given ?? []).filter((g) => g.kind === 'datetime').map((g) => g.address);
      const others = (w?.lost ?? []).filter((x) => !x.nested && !timed.includes(x.address));
      expect(others).toEqual([]);
    });
  }
  const id = `sweep-shut-${what.replaceAll(' ', '-')}`;
  test(`${id}: a form ${what} that has come to open loses nothing either`, marks(id), () => {
    for (const file of files.filter((f) => sweepList.shut.includes(f)))
      expect(gone(file)?.lost ?? [], file).toEqual([]);
  });
}
