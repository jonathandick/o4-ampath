// Scenarios 8, 9 and 10 of docs/design/chart-from-the-replica.md, part 8: whom the stand-in
// answers, what it answers, and that it only reads. No browser is needed.
import { expect, test } from '@playwright/test';
import { patient } from '../lib/backend.ts';
import { PEOPLE } from '../lib/people.ts';
import { ALL_REMINDERS, LETTERS } from './ampath.ts';
import { named } from './pending.ts';
import { rightsOfTheReader, sumsOfTheRecord, sumsOfTheReplica } from './replica.ts';
import {
  addressOf,
  ask,
  day,
  made,
  NOBODY,
  remindersOf,
  userWithNoRole,
  type Said,
} from './stand-in.ts';

/** A refusal: its status, its mark, and not a word about any patient or any reminder. */
function expectRefusal(said: Said, status: number, what: string, uuid?: string): void {
  expect(said.status, what).toBe(status);
  expect(said.mark, `${what}: it is the stand-in that refuses`).toBe('made-up data');
  expect(said.body.result, `${what}: a result`).toBeUndefined();
  for (const [title] of ALL_REMINDERS) expect(said.text, what).not.toContain(title);
  expect(said.text, what).not.toMatch(/Synthetic|Sample|"reminders"|"results"/);
  if (uuid) expect(said.text, `${what}: the patient’s identifier`).not.toContain(uuid);
}

// ---- Scenario 8. Not logged in, no answer.

test(
  ...named(
    'ca8-not-logged-in',
    'without a login, or with one the backend does not know, nothing is told of A, not even whether A exists',
  ),
  async () => {
    const { uuid } = await made('A');
    for (const [what, who] of [
      ['no cookie', null],
      ['a made-up cookie', { cookie: 'JSESSIONID=0123456789ABCDEF0123456789ABCDEF' }],
    ] as const) {
      const [a, nobody] = [await ask(addressOf(uuid), who), await ask(addressOf(NOBODY), who)];
      expectRefusal(a, 401, what, uuid);
      expect([a.status, a.text], `${what}: A and nobody are answered alike`).toEqual([
        nobody.status,
        nobody.text,
      ]);
    }
  },
);

test(
  ...named('ca8-may-not', 'a user who may not read patients is refused, and told nothing of A'),
  async () => {
    const { uuid } = await made('A');
    const user = await userWithNoRole();
    try {
      expectRefusal(await ask(addressOf(uuid), user.login), 403, 'a user with no role', uuid);
    } finally {
      await user.remove();
    }
  },
);

test(
  ...named(
    'ca8-nobody',
    'a patient who does not exist is "no such patient" to a logged-in user, not an empty list',
  ),
  async () => {
    expectRefusal(await ask(addressOf(NOBODY)), 404, 'a patient who does not exist');
  },
);

// ---- Scenario 9. It answers only what it knows.

test(
  ...named(
    'ca9-other-addresses',
    'an address it does not answer is refused in a sentence and never with an empty list',
  ),
  async () => {
    const { uuid } = await made('A');
    for (const at of [
      `patient/${uuid}/clinical-notes?startIndex=0&limit=10`,
      `patient/${uuid}/medical-history-report`,
      `patient/${uuid}/hiv-clinical-reminder`,
      `patient/${uuid}`,
      '',
    ]) {
      const said = await ask(at);
      expectRefusal(said, 404, `"${at}"`);
      expect(said.text, at).toContain('The stand-in does not answer this address');
    }
    const sent = await ask(addressOf(uuid), undefined, 'POST');
    expect([404, 405], 'something sent to it').toContain(sent.status);
  },
);

test(
  ...named(
    'ca9-not-a-date',
    'what is not a patient’s identifier or not a day is refused before anything is asked',
  ),
  async () => {
    const { uuid } = await made('A');
    for (const [id, date] of [
      [uuid, 'today'],
      [uuid, '2026-13-01'],
      [uuid, '2026-02-30'],
      [uuid, "2026-12-25' or '1'='1"],
      ['not-an-identifier', day()],
      [`${uuid}' or '1'='1`, day()],
    ] as const)
      expectRefusal(
        await ask(addressOf(encodeURIComponent(id), encodeURIComponent(date))),
        400,
        `${id} / ${date}`,
      );
  },
);

// ---- Scenario 10. It only reads.

test(
  ...named(
    'ca10-writes-nothing',
    'after every kind of question the replica and the record hold exactly what they held',
  ),
  async () => {
    test.setTimeout(180_000);
    const patients = [
      ...(await Promise.all(LETTERS.map(made))),
      ...(await Promise.all(PEOPLE.map((p) => patient(p.name)))),
    ];
    const before = [sumsOfTheReplica(), sumsOfTheRecord()];
    for (const { uuid } of patients) await remindersOf(uuid);
    const { uuid = '' } = patients[0] ?? {};
    await ask(addressOf(uuid), null);
    await ask(addressOf(NOBODY));
    await ask(addressOf(uuid, 'no-day'));
    await ask(`patient/${uuid}/clinical-notes`);
    await ask(addressOf(uuid), undefined, 'POST');
    expect([sumsOfTheReplica(), sumsOfTheRecord()]).toEqual(before);
  },
);

test(
  ...named(
    'ca10-may-only-read',
    'the stand-in’s login may read what the design names and do nothing else',
  ),
  () => {
    const rights = rightsOfTheReader();
    const wrong = rights.filter(
      (r) => !/^GRANT (USAGE ON \*\.\*|SELECT( \([^)]*\))? ON `(etl|amrs)`\.`\w+`) TO /i.test(r),
    );
    expect(wrong, 'more than reading one table').toEqual([]);
    expect(rights.some((r) => /ON `etl`\.`flat_hiv_summary_v15b`/.test(r))).toBe(true);
    // Of a person: the columns named one by one, and never a table of names.
    for (const r of rights.filter((one) => /ON `amrs`\.`person`/.test(one)))
      expect(r).toMatch(/SELECT \([^)]+\)/i);
    expect(rights.filter((r) => /`person_name`|`patient_identifier`|`users`/.test(r))).toEqual([]);
  },
);
