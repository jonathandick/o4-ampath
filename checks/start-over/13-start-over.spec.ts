// Scenario 13. The start-over command returns every made-up patient to the history of part 4, and
// removes what you entered. (And from part 8, "Start": the command ends with the address, and the
// address answers.)
//
// Run by itself and first: it throws away whatever was entered on this test backend, and leaves the
// other scenarios the starting state they need.
import { expect, test } from '@playwright/test';
import { TPT } from '../chart-alerts/ampath.ts';
import { expectNoNotice, goToChart, LINES, written } from '../chart-alerts/screen.ts';
import { ask, clinicId, haveVisit, must, patient, patientsNamed, SITE, SPA } from '../lib/backend.ts';
import { run } from '../lib/docker.ts';
import { once } from '../lib/once.ts';
import { differences, notAsStated, PEOPLE } from '../lib/people.ts';
import { visitKind } from '../lib/saved.ts';
import { logIn, SLOW } from '../lib/site.ts';

const T = { tag: '@s13' };
/** Entered by the check before the command, as a person might; made up, and gone afterwards. */
const ENTERED = { given: 'Entered', family: 'Bycheck' };
interface Ended {
  status: number | null;
  printed: string;
  /** The visit entered for Wanjiru Sample before the command. */
  visit: string;
}
let ended: Ended;

test.beforeAll(async () => {
  test.setTimeout(1_800_000); // the command waits for the test server; it says itself when it is late
  ended = await once('start-over', enterThenStartOver); // once, however many checks are red
});
async function enterThenStartOver(): Promise<Ended> {
  const [source] = (
    await must<{ results: { uuid: string; identifierType: { uuid: string } }[] }>(
      'GET',
      '/idgen/identifiersource?v=custom:(uuid,identifierType:(uuid))',
    )
  ).results;
  if (!source) throw new Error('the test backend gives no patient identifiers');
  const id = await must<{ identifier: string }>(
    'POST',
    `/idgen/identifiersource/${source.uuid}/identifier`,
    {},
  );
  await must('POST', '/patient', {
    person: {
      names: [{ givenName: ENTERED.given, familyName: ENTERED.family, preferred: true }],
      gender: 'F',
      birthdate: '1990-01-01',
    },
    identifiers: [
      {
        identifier: id.identifier,
        identifierType: source.identifierType.uuid,
        location: await clinicId(),
        preferred: true,
      },
    ],
  });
  expect(await patientsNamed(ENTERED.family), 'entered before the command').toHaveLength(1);
  const known = (await patientsNamed('Wanjiru')).find((p) => p.name === 'Wanjiru Sample');
  if (!known) throw new Error('there is no Wanjiru Sample to enter a visit for');
  const visit = await haveVisit(known.uuid, (await visitKind()).uuid);
  return { ...(await run('./start-over')), visit: visit.uuid };
}

test(
  '13a: ./start-over ends well, with the address, the logins and the clinic, and the address answers',
  T,
  async () => {
    expect(ended.status, ended.printed.slice(-1500)).toBe(0);
    const printed = ended.printed;
    expect(printed).toMatch(/^Ready\. It took \d+ seconds\.$/m);
    expect(printed).toContain(`${SITE}${SPA}`);
    expect(printed).toContain('nurse / Nurse123');
    expect(printed).toContain('admin / Admin123');
    expect(printed).toContain('Mto Clinic (made up)');
    expect((await fetch(`${SITE}${SPA}/`)).status).toBe(200);
  },
);

test(
  '13b: what was entered is gone: the patient, and the visit started for Wanjiru Sample',
  T,
  async () => {
    expect(ended.status, 'the command ended well').toBe(0);
    expect(await patientsNamed(ENTERED.family)).toEqual([]);
    expect(
      (await ask('GET', `/visit/${ended.visit}`)).status,
      'the visit is not on the server',
    ).toBe(404);
  },
);

test('13c: the five made-up patients are there, and no other of their family name', T, async () => {
  expect(ended.status, 'the command ended well').toBe(0);
  const names = (await patientsNamed('Sample'))
    .map((p) => p.name)
    .filter((n) => n.endsWith(' Sample'));
  expect(names.sort()).toEqual(PEOPLE.map((p) => p.name).sort());
});

for (const { name } of PEOPLE)
  test(`13d: ${name} is back to the history of part 4`, T, async () => {
    expect(ended.status, 'the command ended well').toBe(0);
    expect(await differences(name)).toEqual([]);
    expect(await notAsStated(name), 'against test-backend/patients.json').toEqual([]);
  });

// The chart's alerts are worked out from a copy of the record, which the command throws away with
// the rest (docs/reset-and-chart.md). Wanjiru Sample has one of AMPATH's alerts and is there after
// every start: her chart is looked at with nothing else run after ./start-over.
test(
  '13e: after ./start-over, with no further command, Wanjiru Sample’s chart shows her alert',
  T,
  async ({ page, context }) => {
    expect(ended.status, 'the command ended well').toBe(0);
    await logIn(context);
    await goToChart(page, (await patient('Wanjiru Sample')).uuid);
    await expect
      .poll(() => written(page, LINES), { message: 'the lines on her chart', timeout: SLOW })
      .toContain(`${TPT.title}:${TPT.message}`);
    await expectNoNotice(page);
  },
);
