#!/usr/bin/env node
// node site/pages/build.mjs
// Run after the site is built. Writes into site/dist/:
//   what-this-is.html   the page of scenario 12: a plain page, so that it opens before anyone has
//                       logged in and with no server behind it
//   o4-ampath-line.js   the demonstration line (login and home) and the "no server" words
// and adds that script to the site's index.html. Every fact on the page is read from the files of
// this repository; none is typed here but the sentences. The commit
// and the date are left as @O4_COMMIT@, @O4_FOUNDATION@ and @O4_BUILT@, which site/Dockerfile
// fills in.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { formsHere } from '../why.mjs';

const root = new URL('../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const json = (file) => JSON.parse(read(file));
const escape = (words) => words.replace(/[&<>"]/g, (c) => `&#${String(c.charCodeAt(0))};`);

// ---- The modules.
const asked = Object.keys(json('site/ampath-spa-assemble-config.json').frontendModules).sort();
const inSite = Object.keys(json('site/modules.json').modules);
const reasons = new Map(
  read('site/LEFT-OUT.md')
    .split('\n')
    .flatMap((line) => {
      const row = /^\| `([^`]+)` \| [^|]+ \| (.+?) \|$/.exec(line);
      return row ? [[row[1], row[2]]] : [];
    }),
);
const taken = asked.filter((name) => inSite.includes(name));
const left = asked.filter((name) => !inSite.includes(name));
for (const name of left)
  if (!reasons.has(name)) throw new Error(`site/LEFT-OUT.md gives no reason for ${name}`);
const replaced = left.filter((name) => name === '@openmrs/esm-form-entry-app');
const added = inSite.filter((name) => !asked.includes(name));

// ---- The chart's reminders: which of AMPATH's 25 the stand-in works out, and why not the others.
const reminders = json('etl-stand-in/src/clinical/worked-out-here.json');
const copied = read('etl-stand-in/ampath/SOURCE.md');
const copiedCommit = /Commit: `([0-9a-f]{7})/.exec(copied)?.[1] ?? '';
const workedOut = reminders.allOfAmpaths.filter((t) => reminders.workedOutHere.includes(t));
const notWorkedOut = reminders.allOfAmpaths.filter((t) => !reminders.workedOutHere.includes(t));
if (workedOut.length !== reminders.workedOutHere.length || copiedCommit === '')
  throw new Error('the list of reminders worked out here names a title AMPATH does not have');

// ---- The forms.
const { forms, totals } = await formsHere();
const shared = new Set(forms.map((f) => f.name).filter((n, i, all) => all.indexOf(n) !== i));
const named = (f) => (shared.has(f.name) ? `${f.name} (file ${f.file})` : f.name);
const saves = forms.filter((f) => f.savesHere);
const opensOnly = forms.filter((f) => f.opensHere && !f.savesHere);
const lacking = forms.filter((f) => f.engineOpens && !f.opensHere);
// Of those, the ones whose own file has a fault that stops a save: they are among the forms the
// count records as failing (every one of which today is listed for AMPATH in forms/SOURCE.md).
// A failing form that opens here, or that the engine refuses, stays under its own heading.
const failing = new Set(
  json('engine/e2e/forms-count/failing.json').failing.map((f) => `${f.form}.json`),
);
for (const file of failing)
  if (!forms.some((f) => f.file === file))
    throw new Error(`engine/e2e/forms-count/failing.json names a form with no file: ${file}`);
// The line under that heading was approved for nine forms. The WHO labour care guide fails the count
// too (two identical required Provider questions) and stays where it was until the line is approved
// for it.
const notApproved = new Set(['poc who labour care guide v1.0.json']);
const hasFault = (f) => failing.has(f.file) && !notApproved.has(f.file);
const fileFault = lacking.filter(hasFault);
const noConcepts = lacking.filter((f) => !hasFault(f));
const refused = forms.filter((f) => !f.engineOpens);

const item = (words) => `<li>${words}</li>`;
const list = (items) => `<ul>${items.join('')}</ul>`;
const part = (summary, items) =>
  `<details><summary>${escape(summary)} (${String(items.length)})</summary>${list(items)}</details>`;
const moduleLine = (name, why) => item(`<code>${escape(name)}</code>${why ? `: ${escape(why)}` : ''}`);
const formLine = (f, words) => item(`${escape(named(f))}${words ? `: ${escape(words)}` : ''}`);

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>What this is · AMPATH demonstration on O4</title>
<style>
body { margin: 0; font: 1rem/1.5 system-ui, sans-serif; color: #161616; background: #fff; }
header { display: flex; gap: 1rem; justify-content: space-between; padding: 0.75rem 1rem; background: #161616; color: #fff; }
header a { color: #fff; }
main { max-width: 52rem; margin: 0 auto; padding: 1rem; }
img { height: 3rem; }
h2 { margin-block-start: 2rem; font-size: 1.15rem; border-block-end: 1px solid #ccc; }
summary { cursor: pointer; margin-block: 0.5rem; }
li { margin-block-end: 0.15rem; }
code { overflow-wrap: anywhere; }
</style>
</head>
<body>
<header><span>AMPATH demonstration on O4</span><a href="home">Back to the site</a></header>
<main>
<h1>What this is</h1>
<p><img src="ampath-logo.svg" alt="AMPATH’s logo"></p>
<p>A demonstration of O4, an experimental OpenMRS frontend. <b>All patients, clinics and clinicians are made up.</b></p>
<p>It is built from AMPATH’s public OpenMRS 3 distribution and form files. It is not run by AMPATH, nobody at AMPATH has reviewed it, and it is not for patient care. The name and logo above say whose public files it is built from, not who runs it.</p>
<p>Its checks are not proven by planted faults.</p>

<h2>AMPATH’s modules: ${String(asked.length)} on its list, ${String(taken.length)} in this site, ${String(left.length)} not in it</h2>
<h3>In this site</h3>
${part('In this site', taken.map((n) => moduleLine(n)))}
<h3>Replaced</h3>
${part('Replaced by O4’s forms engine, so left out', replaced.map((n) => moduleLine(n, reasons.get(n))))}
<h3>Left out, and why</h3>
${part('Left out', left.filter((n) => !replaced.includes(n)).map((n) => moduleLine(n, reasons.get(n))))}
<p>Added, not on AMPATH’s list: ${added.map((n) => `<code>${escape(n)}</code>`).join(', ')} (OpenMRS’s standard login), and two small modules of this demonstration (O4’s form in the chart, and the link to this page).</p>

<h2>AMPATH’s forms: ${String(totals.forms)} files</h2>
<p>${String(totals.engineOpens)} of the ${String(totals.forms)} forms open in the forms engine. The other ${String(refused.length)} are refused by it.</p>
<p>Fewer open here, because this test server has only some of the concepts: ${String(totals.opensHere)} open here, and ${String(totals.savesHere)} of those can be saved. A form that does not open here says “cannot be opened yet” and why.</p>
<h3>Open, fill and save here</h3>
${part('Open and save here', saves.map((f) => formLine(f, (f.exceptHere ?? []).join(' '))))}
<h3>Open here but cannot be saved</h3>
${part('Open here but cannot be saved', opensOnly.map((f) =>
  formLine(
    f,
    /date is not given/.test(f.whyNot ?? '')
      ? 'the form asks for no date, place or clinician, so nothing in it can be saved'
      : (f.whyNot ?? 'it cannot be saved here'),
  ),
))}
<h3>The engine opens them, but their concepts are not on this test server</h3>
${part('Not on this test server', noConcepts.map((f) => formLine(f, `${String(f.conceptsMissing)} of its concepts are not on this test server`)))}
<h3>The form’s own file has a fault</h3>
<p>Each fault is given in full in the list kept for AMPATH, in <code>forms/SOURCE.md</code>. All of it was judged against the test dictionary, mostly AMPATH’s 2020 export, not their server of today.</p>
${part('The form’s own file has a fault', fileFault.map((f) =>
  formLine(
    f,
    `A question in AMPATH’s file would have its answer refused by a server, or could not be kept.${
      f.conceptsMissing > 0
        ? ` ${String(f.conceptsMissing)} of its concepts are not on this test server either.`
        : ''
    }`,
  ),
))}
<h3>Refused by the forms engine</h3>
${part('Refused', refused.map((f) => formLine(f, f.reasons.join(' '))))}

<h2>The chart’s reminders: AMPATH’s own, from a stand-in server on made-up data</h2>
<p>When a chart is opened, AMPATH’s own reminders module asks AMPATH’s report server for the patient’s reminders. That server is not here. A small stand-in server of ours answers in its place, on made-up data, from a copy of the record that somebody takes by running <code>reports/chart.sh</code>. It is not AMPATH’s server.</p>
<p>The words, the colours and the order of every reminder are AMPATH’s own. The stand-in runs unedited copies of three files of AMPATH’s public report server (<code>AMPATH/etl-rest-server</code> at commit <code>${escape(copiedCommit)}</code>): its query and its program. Nothing of ours is among the reminders. One plain grey line above them says when the copy was taken.</p>
<p><b>A chart without a line here is not a chart AMPATH would leave empty.</b> AMPATH has ${String(reminders.allOfAmpaths.length)} reminders. The stand-in lets through only those whose rule reads nothing but what the copy truly holds: ${String(workedOut.length)} today. The others are held back, each for the reason beside it, and for some patients AMPATH’s own query turns one of them on (<code>CD4 Reminder</code>) which is then not shown.</p>
<h3>Worked out here (${String(workedOut.length)})</h3>
${list(workedOut.map((title) => item(`<code>${escape(title)}</code>`)))}
<h3>Not worked out here (${String(notWorkedOut.length)}), and why</h3>
${list(notWorkedOut.map((title) => item(`<code>${escape(title)}</code>: ${escape(reminders.whyNot[title] ?? reminders.whyNotOtherwise)}`)))}
<p>AMPATH’s words are kept as written, odd spelling and spacing included. Three more things the stand-in does differently are listed in <code>etl-stand-in/README.md</code>: it asks the record itself whether the logged-in user may see the patient; it leaves <code>TPT Initiation Reminder</code> out, in silence, for a patient who is on TPT and whose start date was lost by a known fault of AMPATH’s summary program; and it never sends a query’s text.</p>

<h2>Mocked, and absent</h2>
<p>Mocked: nothing. What is absent is left out, not imitated:</p>
${list(
  [
    'AMPATH’s data server: so there is no HIV summary and there are no reports. For the chart’s reminders alone, the stand-in server above answers in its place.',
    'AMPATH’s one-time login codes: OpenMRS’s own login stands in.',
    'The national health information exchange and its registry.',
    'The backend modules that AMPATH’s own screens need.',
  ].map((words) => item(escape(words))),
)}

<h2>What you cannot do yet</h2>
${list(
  [
    '“Prescribe drug” in the adult return form is drawn and does nothing.',
    `Open the ${String(refused.length)} forms the engine refuses, or the ${String(lacking.length)} whose concepts this test server lacks.`,
    'Use AMPATH’s own modules listed above as left out.',
    'See AMPATH’s chart menu and clinic pages: this is OpenMRS’s standard chart menu.',
    'Log in with AMPATH’s one-time codes.',
    'See the HIV summary or reports, or any of AMPATH’s reminders but the two worked out here.',
    'Rely on the clinical content: the concepts that stand in for AMPATH’s (stand-ins) were matched by name, and no clinician has checked them.',
  ].map((words) => item(escape(words))),
)}

<h2>Built</h2>
<p>From commit <code>@O4_COMMIT@</code> of this distribution, with O4’s foundation at <code>@O4_FOUNDATION@</code>, on @O4_BUILT@.</p>
</main>
</body>
</html>
`;

const dist = new URL('site/dist/', root);
writeFileSync(new URL('what-this-is.html', dist), page);
for (const [from, to] of [
  ['site/pages/line.js', 'o4-ampath-line.js'],
  ['site/pages/line.css', 'o4-ampath-line.css'],
  ['site/assets/ampath-logo.svg', 'ampath-logo.svg'],
])
  copyFileSync(new URL(from, root), new URL(to, dist));
const index = new URL('index.html', dist);
const html = readFileSync(index, 'utf8');
if (!html.includes('o4-ampath-line.js')) {
  const tags =
    '<link rel="stylesheet" href="/openmrs/spa/o4-ampath-line.css"><script defer src="/openmrs/spa/o4-ampath-line.js"></script>';
  if (!html.includes('</head>')) throw new Error('site/dist/index.html has no </head>');
  writeFileSync(index, html.replace('</head>', `${tags}</head>`));
}
process.stdout.write(`pages: "What this is" and the line are in ${fileURLToPath(dist)}\n`);
