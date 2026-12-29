// Scenario 12. The "What this is" page says, on one screen: that all data is made up; that the site
// is built from AMPATH's public distribution and form files, is not run by AMPATH, has not been
// reviewed by AMPATH and is not for patient care; which of AMPATH's 57 modules are in it, which are
// left out and why; how many of AMPATH's 125 forms open (69 today), which can be saved here, which
// are refused; what is mocked (in the first cut: nothing; what is absent is left out, and said); and
// the commit and date the site was built from.
//
// Each fact is compared with its source, not with a number written here: the module list files, the
// forms engine's census in engine/, the concepts on the test backend, the built site.
import { expect, test } from '@playwright/test';
import { missing } from '../lib/concepts.ts';
import { version } from '../lib/docker.ts';
import { once } from '../lib/once.ts';
import { ampathModules, census, json } from '../lib/repo.ts';
import { lineOf, readThePage, type ThePage } from '../lib/the-page.ts';

const T = { tag: '@s12' };
const REFUSED = /refused|cannot be opened/i;
// The line under "The form's own file has a fault" says a server would refuse an answer. That is not
// the forms engine refusing the form, so 12d sets the sentence aside before it looks.
const FILE_FAULT =
  'A question in AMPATH’s file would have its answer refused by a server, or could not be kept.';
const SAVED_HERE = /sav(e|ed) here/i;
const NOT_SAVED_HERE = /(cannot|can ?not|can’t|can't|not) be saved|not on this test server/i;
let page_: ThePage;
test.beforeEach(async ({ page }) => {
  page_ = await once('the-page', () => readThePage(page));
});
/** The files by the two names a reader may know a form by, and the ones two files share. */
const forms = census();
const nameIsShared = (name: string): boolean => forms.filter((f) => f.name === name).length > 1;
const namesOf = (f: { file: string; name: string }): string[] =>
  nameIsShared(f.name) ? [f.file, `${f.file}.json`] : [f.name, f.file, `${f.file}.json`];

test(
  '12a: that everything in it is made up, and that it is not AMPATH’s, nor reviewed, nor for care',
  T,
  () => {
    expect(page_.words).toMatch(/\ball\b[^.]*\bmade[ -]up\b/i);
    expect(page_.words).toMatch(/built from AMPATH[’']s public[^.]*\bform files\b/i);
    expect(page_.words).toMatch(/not run by AMPATH/i);
    expect(page_.words).toMatch(/(not|nobody|no one)[^.]*\breviewed\b/i);
    expect(page_.words).toMatch(/not for patient care/i);
  },
);

test('12b: each of AMPATH’s 57 modules by name: in the site, or left out and why', T, () => {
  const inSite = Object.keys(
    (json('site/modules.json') as { modules: Record<string, string> }).modules,
  );
  const modules = ampathModules();
  expect(modules).toHaveLength(57);
  expect(page_.words).toMatch(/\b57\b/);
  expect(page_.words).toMatch(
    new RegExp(`\\b${String(modules.filter((m) => inSite.includes(m)).length)}\\b`),
  );
  const wrong: string[] = [];
  for (const name of modules) {
    const line = lineOf(page_, name, name.replace(/^@[^/]+\//, ''));
    if (!line) {
      wrong.push(`${name}: not on the page`);
      continue;
    }
    const out = /left out|replaced|does not build|not in (this|the) site/i.test(line.under);
    if (inSite.includes(name) && out)
      wrong.push(`${name}: is in the site, and the page has it left out`);
    if (!inSite.includes(name) && !out)
      wrong.push(`${name}: is left out, and the page does not say so`);
    if (!inSite.includes(name) && line.words.split(' ').length < 4)
      wrong.push(`${name}: left out with no reason`);
  }
  expect(wrong).toEqual([]);
});

test(
  '12c: how many of the 125 forms open and how many are refused, as the engine counts them',
  T,
  () => {
    const refused = forms.filter((f) => f.refused).length;
    expect(forms).toHaveLength(125);
    const near = (n: number, words: RegExp) =>
      new RegExp(
        `\\b${String(n)}\\b[^.]{0,80}(${words.source})|(${words.source})[^.]{0,80}\\b${String(n)}\\b`,
        'i',
      );
    expect(page_.words).toMatch(/\b125\b/);
    expect(page_.words, 'the number that open').toMatch(near(125 - refused, /\bopen\b/));
    expect(page_.words, 'the number refused').toMatch(near(refused, /\brefused\b/));
  },
);

test(
  '12d: every refused form by name, with the reason; and no form that opens among them',
  T,
  () => {
    const wrong: string[] = [];
    for (const f of forms) {
      const line = lineOf(page_, ...namesOf(f));
      const said = line !== undefined && REFUSED.test(line.under.replaceAll(FILE_FAULT, ''));
      if (!line) wrong.push(`${f.file}: not on the page`);
      else if (f.refused && !said) wrong.push(`${f.file}: refused, and the page does not say so`);
      else if (!f.refused && said) wrong.push(`${f.file}: opens, and the page has it refused`);
      else if (f.refused) {
        const names = namesOf(f).sort((a, b) => b.length - a.length);
        const reason = names.reduce((w, n) => w.replace(n, ''), line.words).trim();
        if (reason.split(' ').length < 4) wrong.push(`${f.file}: refused with no reason`);
      }
    }
    expect(wrong).toEqual([]);
  },
);

test(
  '12e: which of the forms that open can be saved here, as the test server’s concepts decide',
  T,
  async () => {
    test.setTimeout(180_000);
    const wrong: string[] = [];
    let saved = 0;
    for (const f of forms.filter((one) => !one.refused)) {
      const line = lineOf(page_, ...namesOf(f));
      if (!line) continue; // 12d says so
      const no = NOT_SAVED_HERE.test(line.under);
      const yes = !no && SAVED_HERE.test(line.under);
      if (yes) saved++;
      if (!yes && !no) wrong.push(`${f.file}: the page does not say whether it can be saved here`);
      const lacks = await missing(f.file);
      if (yes && lacks.questions.length > 0)
        wrong.push(
          `${f.file}: said to save here, and ${String(lacks.questions.length)} of its questions have no concept on the server`,
        );
      // A form with every concept may still not save, or save only in part; then its line says why.
      const says = namesOf(f)
        .reduce((w, n) => w.replace(n, ''), line.words)
        .trim();
      if (no && lacks.questions.length + lacks.answers.length === 0 && says.split(' ').length < 4)
        wrong.push(
          `${f.file}: said not to save here with no reason, and the server has every concept`,
        );
    }
    expect(wrong).toEqual([]);
    // Part 1: "Today that is certain for four".
    for (const f of [
      'poc adult return encounter form v2.1',
      'poc triage encounter form v1.2',
      'poc lab order encounter form v1.3',
      'poc newborn and infant review form v1.0',
    ]) {
      const one = forms.find((x) => x.file === f);
      const line = one && lineOf(page_, ...namesOf(one));
      expect(line?.under ?? 'not on the page', f).toMatch(SAVED_HERE);
    }
    expect(saved).toBeGreaterThanOrEqual(4);
  },
);

test('12f: that nothing is mocked, and what is absent', T, () => {
  expect(page_.words).toMatch(/\bmocked\b[^.]{0,40}\bnothing\b|\bnothing\b[^.]{0,40}\bmocked\b/i);
  for (const absent of [/HIV summar(y|ies)/i, /reminders/i, /reports/i])
    expect(page_.words, String(absent)).toMatch(absent);
});

test('12g: what you will not be able to do yet, as part 1 lists it', T, () => {
  expect(page_.words, 'prescribing').toMatch(/prescribe drug[^.]*(does nothing|not work)/i);
  expect(page_.words, 'AMPATH’s chart menu').toMatch(
    /(chart|clinic) (menu|pages)|chart[’']s menu/i,
  );
  expect(page_.words, 'one-time codes').toMatch(/one-time/i);
  expect(page_.words, 'the clinical content').toMatch(/no clinician has[^.]*check/i);
  expect(page_.words, 'the stand-in concepts').toMatch(/stand-?ins?/i);
});

test('12h: the commit and the date the site was built from', T, async () => {
  const built = await version();
  expect(built.commit).toMatch(/^[0-9a-f]{40}$/);
  const named = page_.words.match(/\b[0-9a-f]{7,40}\b/g) ?? [];
  expect(
    named.some((c) => built.commit.startsWith(c)),
    `${built.commit.slice(0, 10)} among ${named.join(', ')}`,
  ).toBe(true);
  const [y = '', m = '', d = ''] = built.built.slice(0, 10).split('-');
  const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(m) - 1] ?? '';
  expect(page_.words, `built on ${built.built}`).toMatch(
    new RegExp(`${y}-${m}-${d}|\\b0?${String(Number(d))}[ -]${month}[a-z]*[ -]${y}`),
  );
});
