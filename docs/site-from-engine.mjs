// node docs/site-from-engine.mjs [folder for the pictures]
// Shows, on the running site, how a saved form is corrected: a made-up patient's triage form is
// filled and saved by the screen, opened again, and its date changed together with an answer in a
// group, in one press of Save. Prints the requests the page sent, and every reading that the server
// then holds (GET /obs), each of which must be held once. Exit code 1 when either is not so.
// Needs the site of ./start and a browser for Playwright. It adds one patient and strikes them out.
import assert from 'node:assert/strict';
import console from 'node:console';
import { createRequire } from 'node:module';
import process from 'node:process';

const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = `http://localhost:${process.env.O4_AMPATH_PORT ?? '8050'}/openmrs`;
const REST = `${SITE}/ws/rest/v1`;
const FORM = 'POC OPD Triage Encounter Form v1.2';
const AUTH = `Basic ${btoa('admin:Admin123')}`; // the test backend's well-known login
const SUDDEN = 'a8a4751c-1350-11df-a1f1-0026b9348838'; // the form file's answer "Sudden"
const pictures = process.argv[2];
const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

async function call(method, at, data) {
  const r = await fetch(`${REST}${at}`, {
    method,
    headers: { Authorization: AUTH, 'Content-Type': 'application/json' },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${at}: ${r.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const clinic = (await call('GET', '/location?q=Mto%20Clinic&v=custom:(uuid)')).results[0].uuid;
const source = (await call('GET', '/idgen/identifiersource?v=full')).results.find(
  (s) => s.identifierType.name === 'OpenMRS ID' && !s.retired,
);
const { identifier } = await call('POST', `/idgen/identifiersource/${source.uuid}/identifier`, {});
const patient = (
  await call('POST', '/patient', {
    person: {
      names: [{ givenName: 'Trial', familyName: 'Madeup' }],
      gender: 'F',
      birthdate: '1992-03-01',
    },
    identifiers: [
      { identifier, identifierType: source.identifierType.uuid, location: clinic, preferred: true },
    ],
  })
).uuid;
const kind = (await call('GET', '/visittype?q=Triage&v=custom:(uuid)')).results[0]?.uuid
  ?? (await call('GET', '/visittype?v=custom:(uuid)')).results[0].uuid;
await call('POST', '/visit', {
  patient,
  visitType: kind,
  location: clinic,
  startDatetime: `${day(-6)}T06:00:00.000+0000`,
});

/** Every reading the server holds for the patient, the group it is in beside it. */
async function readings() {
  const { results } = await call(
    'GET',
    `/obs?patient=${patient}&limit=100&v=custom:(uuid,concept:(uuid,display),value,obsDatetime,voided,obsGroup:(uuid,voided),groupMembers:(uuid))`,
  );
  return results.map((o) => ({
    what: o.concept.display,
    value: o.value?.display ?? o.value ?? '(group)',
    answer: o.value?.uuid ?? '',
    day: o.obsDatetime.slice(0, 10),
    group: o.obsGroup ? (o.obsGroup.voided ? 'STRUCK OUT' : 'live') : '',
  }));
}

const show = (all) =>
  console.table(all.map(({ what, value, day: on, group }) => ({ what, value, day: on, group })));

const browser = await chromium.launch();
let failed = false;
try {
  const context = await browser.newContext({
    deviceScaleFactor: 1,
    viewport: { width: 1440, height: 1000 },
    timezoneId: 'UTC',
    locale: 'en-GB',
  });
  await context.request.get(`${REST}/session`, {
    headers: { Authorization: `Basic ${btoa('nurse:Nurse123')}` },
  });
  await context.request.post(`${REST}/session`, { data: { sessionLocation: clinic } });
  const page = await context.newPage();
  page.setDefaultTimeout(25_000);
  const sent = [];
  page.on('request', (r) => {
    if (r.method() === 'GET' || !/\/ws\/rest\/v1\/encounter/.test(r.url())) return;
    const one = { to: `${r.method()} ${r.url().replace(REST, '')}`, body: r.postDataJSON() };
    sent.push(one);
    void r.response().then((a) => (one.status = a?.status()));
  });
  const form = page.locator('[data-o4-form]');
  const box = (id, nth = 0) =>
    form.locator(`[data-o4-question="${id}"]`).nth(nth).locator('[data-o4-input]').first();
  const choose = async (id, label, nth) => {
    const option = box(id, nth).locator('option').filter({ hasText: label }).first();
    await box(id, nth).selectOption(await option.getAttribute('value'));
  };
  const type = async (id, words) => {
    await box(id).fill(String(words));
    await box(id).blur();
  };
  const confirmDate = async () => {
    const yes = form.locator('[data-o4-action="confirm"]');
    if (await yes.isVisible().catch(() => false)) await yes.click();
  };
  const press = async () => {
    await form.locator('[data-o4-action="save"]').first().click();
    await page.waitForTimeout(800);
    await confirmDate();
    await form.waitFor({ state: 'detached' });
  };

  // 1. A new form, saved by the screen.
  await page.goto(`${SITE}/spa/patient/${patient}/chart/patient-summary`);
  await page.getByRole('button', { name: 'Clinical forms' }).first().click();
  await page.getByText(FORM).first().click();
  await box('temperature').waitFor();
  await type('encDate', day(-4));
  if (!(await box('cOmplaIntField').isVisible().catch(() => false)))
    await form.locator('[data-o4-action="addRow"]').first().click();
  await choose('cOmplaIntField', 'Abdominal pain');
  await choose('onsetStatus', 'Gradual');
  for (const [id, value] of Object.entries({
    temperature: 36.8, pulseRate: 78, sysBP: 118, diasBP: 76, respRate: 16,
  }))
    await type(id, value);
  await press();
  console.log(`The form is saved, for ${day(-4)}. The server holds:`);
  const before = await readings();
  show(before);
  sent.length = 0;

  // 2. Opened again: the date and an answer in the group, in one save.
  await page.goto(`${SITE}/spa/patient/${patient}/chart/patient-summary`);
  await page.getByRole('link', { name: 'Visits', exact: true }).first().click();
  await page.getByRole('tab', { name: 'All encounters' }).click();
  const row = page.getByRole('row').filter({ hasText: FORM })
    .filter({ has: page.getByRole('button', { name: 'Encounter table actions menu' }) }).first();
  await row.getByRole('button', { name: 'Encounter table actions menu' }).click();
  await page.getByRole('menuitem', { name: 'Edit this encounter' }).click();
  await box('temperature').waitFor();
  await choose('onsetStatus', 'Sudden');
  await type('encDate', day(-3));
  if (pictures) await page.screenshot({ path: `${pictures}/before-save.png` });
  await press();
  await page.waitForTimeout(500);
  if (pictures) await page.screenshot({ path: `${pictures}/after-save.png` });

  console.log(`\nThe date changed to ${day(-3)} and the onset to Sudden, in one press of Save.`);
  console.log(`Requests sent: ${sent.length}`);
  for (const each of sent) console.log(`  ${each.to} -> ${each.status}\n    ${JSON.stringify(each.body)}`);
  const after = await readings();
  console.log('The server holds:');
  show(after);

  const check = (words, test) => {
    try {
      test();
      console.log(`yes  ${words}`);
    } catch (error) {
      failed = true;
      console.log(`NO   ${words}\n     ${error.message.split('\n')[0]}`);
    }
  };
  check('two requests were sent', () => assert.equal(sent.length, 2));
  check('the first has the answer and no date', () => {
    assert.ok(sent[0]?.body.obs?.length > 0);
    assert.ok(!('encounterDatetime' in sent[0].body));
  });
  check('the last has the date and nothing else', () =>
    assert.deepEqual(Object.keys(sent[1]?.body ?? {}), ['encounterDatetime']));
  const names = (all) => all.map((o) => o.what).sort();
  check('every reading is held once: the same ones as before', () => {
    assert.deepEqual(names(after), names(before));
    assert.equal(new Set(names(after)).size, after.length);
  });
  check('none is live under a struck group', () =>
    assert.equal(after.filter((o) => o.group === 'STRUCK OUT').length, 0));
  check('the onset is Sudden', () =>
    assert.deepEqual(after.filter((o) => o.what === 'ONSET').map((o) => o.answer), [SUDDEN]));
  check('every reading has the new date', () =>
    assert.deepEqual([...new Set(after.map((o) => o.day))], [day(-3)]));
} finally {
  await browser.close();
  await call('DELETE', `/patient/${patient}?reason=trial`);
}
process.exit(failed ? 1 : 0);
