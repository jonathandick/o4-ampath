// The page the new count prints, and its list of forms that fail (docs/design/
// the design note.md, section 22i, item 3).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Failure, Result } from './one-form.js';

const folder = path.resolve(import.meta.dirname, '..');
export const resultsFolder = path.join(folder, '.results');
export interface Listed extends Failure {
  form: string;
}
const listIn = (file: string): Listed[] =>
  (JSON.parse(readFileSync(path.join(folder, file), 'utf8')) as { failing: Listed[] }).failing;
/** The forms that fail today. Only shrinks, but for a form named on opened-since.json. */
export const failingList = (): Listed[] => listIn('failing.json');
/** The same list as the first run printed it. Never edited. */
export const firstList = (): Listed[] => listIn('first-count.json');
/** Forms that did not open at the first count and open now, each with why. */
export const openedSinceList = (): { form: string; reason: string }[] =>
  (
    JSON.parse(readFileSync(path.join(folder, 'opened-since.json'), 'utf8')) as {
      opened: { form: string; reason: string }[];
    }
  ).opened;

const mark = (required: boolean | null): string =>
  required === null ? 'no one question' : required ? 'required' : 'not required';
const line = (r: Result & { failure: Failure }): string =>
  `- **${r.form}** · \`${r.failure.cause}\` · ${r.failure.words} (${r.failure.question ? `“${r.failure.question}”, ` : ''}${mark(r.failure.required)})`;

export interface Run {
  inUse: number;
  open: number;
  /** Only some of the forms were asked for (FORMS_COUNT_ONLY). */
  part: boolean;
  results: Result[];
  leftOut: { uuid: string; name: string }[];
  /** Forms on which the count itself broke: neither passed nor failed, and the run is red. */
  noResult: string[];
  seconds: number;
}
export function printPage(run: Run, listed: Listed[]): string {
  const failed = run.results.filter((r): r is Result & { failure: Failure } => r.failure !== null);
  const passed = run.results.filter((r) => r.failure === null);
  const today = run.results.filter((r) => r.datedTodayOnly);
  const testData = failed.filter((r) => r.failure.cause === 'testData');
  const others = failed.filter((r) => r.failure.cause !== 'testData');
  const byCause = new Map<string, number>();
  for (const r of failed) byCause.set(r.failure.cause, (byCause.get(r.failure.cause) ?? 0) + 1);
  const moved = failed.flatMap((r) => {
    const was = listed.find((l) => l.form === r.form);
    return was && was.cause !== r.failure.cause
      ? [`- **${r.form}** · was \`${was.cause}\`, is \`${r.failure.cause}\``]
      : [];
  });
  const none = ['None.'];
  return [
    run.part
      ? `Not the whole count: ${String(run.results.length)} of the forms were asked for (FORMS_COUNT_ONLY).`
      : `**${String(passed.length)} of ${String(run.open)} forms in use that open are filled, saved and read back (of ${String(run.inUse)} in use). ${String(passed.filter((r) => r.datedTodayOnly).length)} of the ${String(passed.length)} are dated today only.**`,
    '',
    ...(run.noResult.length > 0
      ? [
          `**The count is not whole: it broke on ${String(run.noResult.length)} form(s), which are neither passed nor failed here:** ${run.noResult.join('; ')}.`,
          '',
        ]
      : []),
    `By cause: ${[...byCause].map(([c, n]) => `${c} ${String(n)}`).join(', ') || 'none fails'}.`,
    '',
    '## Forms that fail',
    '',
    ...(others.length > 0 ? others.map(line) : none),
    '',
    "## Forms that fail for the test data, not shown to be the form's or the engine's fault",
    '',
    ...(testData.length > 0 ? testData.map(line) : none),
    '',
    `Concepts left out by the loader: ${run.leftOut.map((c) => `“${c.name.trim()}” (${c.uuid})`).join('; ') || 'none'}.`,
    '',
    '## Forms dated today only',
    '',
    ...(today.length > 0
      ? today.map((r) => `- ${r.form}${r.failure ? ` (fails: ${r.failure.cause})` : ' (passes)'}`)
      : none),
    '',
    '## Forms on the list that fail for another cause now',
    '',
    ...(moved.length > 0 ? moved : none),
    '',
    `Time: ${String(Math.round(run.seconds))} s for the forms, the loading not included. The slowest: ${[
      ...run.results,
    ]
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, 3)
      .map((r) => `${r.form}, ${r.seconds.toFixed(1)} s, ${String(r.answered)} answers`)
      .join('; ')}.`,
    '',
  ].join('\n');
}
/** Writes the page, every result, and the list as this run would have it (nothing reads the last). */
export function writeResults(run: Run, page: string): void {
  mkdirSync(resultsFolder, { recursive: true });
  const write = (file: string, text: string): void => {
    writeFileSync(path.join(resultsFolder, file), text);
  };
  write('count.md', page);
  write('results.json', `${JSON.stringify(run, null, 2)}\n`);
  const failing = run.results.flatMap((r) => (r.failure ? [{ form: r.form, ...r.failure }] : []));
  if (!run.part) write('failing-as-found.json', `${JSON.stringify({ failing }, null, 2)}\n`);
}
