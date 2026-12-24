// Sprint 7 on the screen: the last visit's values by the new shapes of rule, the kind of visit, an id
// on several questions, and the new kinds of question (specs/o4-forms-s7-amendment.md, rows S7-Ra,
// Rg, Rh, Rn, Va, Vd, Ve, Ia to Id and Ka to Kl; the mockups S7 66 to 75). Written by session 7E from
// those and section 21 of the design note alone; the screen's code is not read. Every person is made
// up.
import { expect, test, type Page } from '@playwright/test';
import { NO, YES, onePage, section as sectionOf, formOf, type Json } from '../support/made-up.js';
import {
  action,
  announced,
  banner,
  chosen,
  chosenIds,
  removeOf,
  said,
  search,
  status,
} from '../support/s6.js';
import {
  ASPIRIN,
  CONCEPTS,
  COUGH,
  KIND_D164,
  PLAIN_KIND,
  answer,
  conceptOf,
  give,
  heldNow,
  labelOf,
  lifted,
  mend,
  nothingUntilEnter,
  openSaved,
  raw,
  refusal,
  report,
  result,
  returnDate,
  save,
  searchAndChoose,
  section,
  sentFor,
  sentObs,
  seven,
  showReport,
  state,
  v21,
  visitOf,
  writesOfEdit,
} from '../support/s7.js';
import {
  PIECE,
  axeProblems,
  calls,
  describedBy,
  input,
  open,
  panel,
  row,
  tabTo,
  titled,
  typeInto,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

// ---- The last visit's values (S5's "Use this value" and fill).

const LAST = '2026-11-21T09:00:00.000+0000';
/** An observation of the last visit; `group` the id of the group observation it is in. */
const past = (
  uuid: string,
  concept: string,
  value: unknown,
  group: string | null = null,
): Json => ({
  uuid,
  namespace: 'o4-forms',
  path: null,
  concept,
  value,
  group,
});
const lastVisit = (...observations: Json[]): Setup => ({
  lastTriage: { instant: LAST, observations },
});
const offered = (page: Page, id: string) =>
  row(page, id).locator('[data-o4-action="useLastValue"]');
const FP_GROUP = '767e8060-5272-4927-ab78-97534a4499ef';
const FP_METHOD = conceptOf('fpMethod');
const IMPLANT = answer('fpMethod', '3-year implant');

check(
  's7-screen-Ra',
  'S7-Ra: v2.1’s contraception question, its rule word for word: the last visit holds the family planning group with a 3-year implant inside: "Use this value" is offered; pressed by keyboard it is the answer; the same method outside any group (S7-Rb) offers nothing (planted faults 1 and 2)',
  async ({ page }) => {
    // Less its hide, which names questions this form does not have.
    const formText = onePage('the last visit, inside a group', [lifted('fpMethod', 'hide')]);
    await open(
      page,
      seven(formText, {
        ...lastVisit(
          past('last-group', FP_GROUP, null),
          past('last-method', FP_METHOD, IMPLANT, 'last-group'),
        ),
      }),
    );
    await expect(input(page, 'fpMethod')).toHaveValue('');
    await offered(page, 'fpMethod').focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'fpMethod')).toHaveValue(IMPLANT);
    await expect(input(page, 'fpMethod')).toBeFocused();
    const other = await page.context().newPage();
    await open(other, seven(formText, lastVisit(past('last-method', FP_METHOD, IMPLANT))));
    await expect(offered(other, 'fpMethod')).toHaveCount(0);
    await expect(input(other, 'fpMethod')).toHaveValue('');
  },
);

const PLAN = conceptOf('arvPlan');
const ON_ART = conceptOf('onArt');
check(
  's7-screen-Rg',
  'S7-Rg, S7-Rh: v2.1’s "Is the patient on ART?", its rules word for word: after a visit whose ART plan was "Start ARVs" the value offered is "Yes"; after one that held "No", and no such plan, it is "No" (the concept is coded in the test backend: test data, Q2; planted fault 6)',
  async ({ page }) => {
    // Less its check, which names a question this form does not have.
    const formText = onePage('on ART', [lifted('onArt', 'validators')]);
    await open(
      page,
      seven(formText, lastVisit(past('last-plan', PLAN, answer('arvPlan', 'Start ARVs')))),
    );
    await offered(page, 'onArt').focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'onArt')).toHaveValue(YES);
    // The form fills it by itself when the last visit held an answer (its own condition; S5-19).
    const other = await page.context().newPage();
    await open(other, seven(formText, lastVisit(past('last-art', ON_ART, NO))));
    await expect(input(other, 'onArt')).toHaveValue(NO);
    await expect(row(other, 'onArt').locator('[data-o4-fill-mark]')).toContainText('21 Nov 2026');
  },
);

check(
  's7-screen-last-label',
  'Review 6, item 3, point 7: the line beside a drop-down gives the last visit’s value by its label, never by its id; so does the line beside a tick-box list',
  async ({ page }) => {
    const FELT = conceptOf('current_art_regimen_adult');
    const REGIMEN = answer('current_art_regimen_adult', 'TDF300mg/3TC300mg/EFV600mg');
    const formText = onePage('the last value by its label', [
      lifted('fpMethod', 'hide', 'historicalExpression'),
      lifted(
        'current_art_regimen_adult',
        'hide',
        'validators',
        'historicalExpression',
        'historicalPrepopulateCondition',
      ),
    ]);
    await open(
      page,
      seven(
        formText,
        lastVisit(past('last-method', FP_METHOD, IMPLANT), past('last-regimen', FELT, REGIMEN)),
      ),
    );
    for (const [id, label, uuid] of [
      ['fpMethod', '3-year implant', IMPLANT],
      ['current_art_regimen_adult', 'TDF300mg/3TC300mg/EFV600mg', REGIMEN],
    ] as const) {
      const line = row(page, id).locator('[data-o4-last-value]');
      await expect(line, id).toContainText(label);
      await expect(line, id).toContainText('21 Nov 2026');
      await expect(line, id).not.toContainText(uuid);
    }
    expect(await axeProblems(page)).toEqual([]);
  },
);

// ---- The kind of visit (S7 66).

const PHDP = '__HnKEzCuJE';
const visitLine = (page: Page) => page.locator('[data-o4-visit]');

check(
  's7-screen-Va',
  'S7-Va: v2.1 opened in a visit of the kind d164c76c: "PHDP" of "Positive Health … Prevention Services" is asked, and the form names the kind; in a kind it does not name, the question is not asked and that kind is named; axe clean (S7 66; planted fault 11)',
  async ({ page }) => {
    const man = v21('male', '1974-03-14');
    await open(page, { ...man, ...visitOf(KIND_D164) });
    await expect(row(page, PHDP)).toHaveCount(1);
    await expect(visitLine(page)).toHaveAttribute('data-o4-visit', 'known');
    await expect(visitLine(page)).toContainText(KIND_D164.display);
    expect(await axeProblems(page)).toEqual([]);
    const other = await page.context().newPage();
    await open(other, man);
    await expect(row(other, PHDP)).toHaveCount(0);
    await expect(visitLine(other)).toHaveAttribute('data-o4-visit', 'known');
    await expect(visitLine(other)).toContainText(PLAIN_KIND.display);
  },
);

/** Two questions: one asked in the kind d164c76c alone, one always. */
const BY_KIND = onePage('the kind of visit', [
  { ...lifted(PHDP, 'required'), id: 'byKind' },
  lifted('muac'),
]);

check(
  's7-screen-Vd',
  'S7-Vd: no visit is found: the form opens, the question that hangs on the kind of visit is shown as for none, and one line says that no visit was found and that such questions are shown so; axe clean (S7 66; planted fault 13)',
  async ({ page }) => {
    const setup = seven(BY_KIND, { visit: null });
    delete setup.visitTypeUuid;
    await open(page, setup);
    await expect(visitLine(page)).toHaveCount(1);
    await expect(visitLine(page)).toHaveAttribute('data-o4-visit', 'none');
    await expect(visitLine(page)).toContainText(/no visit was found/i);
    await expect(visitLine(page)).toContainText(/kind of visit/i);
    await expect(row(page, 'byKind')).toHaveCount(0);
    await expect(row(page, 'muac')).toHaveCount(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's7-screen-Ve',
  'S7-Ve: the visit cannot be read: the form is not opened with a guess: "The visit" is named, no question is drawn; "Try again", by keyboard, opens it in the kind the server then gives; axe clean (S7 66; planted fault 13)',
  async ({ page }) => {
    const setup = { ...seven(BY_KIND), ...visitOf(KIND_D164), fail: ['visitOf'] };
    await open(page, setup, 'fetchFailed');
    await expect(panel(page)).toContainText(/the (patient[’']s )?visit/i);
    await expect(page.locator('[data-o4-question]')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await mend(page);
    await action(page, 'tryAgain').focus();
    await page.keyboard.press('Enter');
    await state(page, 'open');
    await expect(row(page, 'byKind')).toHaveCount(1);
    await expect(visitLine(page)).toContainText(KIND_D164.display);
  },
);

// ---- An id on several questions (S7 67).

const MG = conceptOf('numberMg');
const GROUPS = [
  ['mental', 'Mental health drugs started', 'mentaldetailed'],
  ['hyper', 'Hypertension drugs started', 'hyperdetailed'],
  ['diabetes', 'Diabetes drugs started', 'diabetesdetailed'],
] as const;
/** v2.1's three groups with one id inside, made groups that do not repeat, and never hidden. */
const threeOf = (...more: Json[]): string =>
  onePage('one id on three questions', [
    ...GROUPS.map(([id, label, from]) => ({
      label,
      id,
      type: 'obsGroup',
      questionOptions: { rendering: 'group', concept: raw(from).questionOptions?.concept },
      questions: [lifted('numberMg', 'hide')],
    })),
    ...more,
  ]);

check(
  's7-screen-Ia',
  'S7-Ia: one id on three questions, each inside a different group and named by no rule: the form opens; its report says so once, naming the id, the question and the three groups, for the form’s author, as an open form’s report; axe clean (S7 67; planted fault 14)',
  async ({ page }) => {
    await open(page, seven(threeOf()));
    await expect(page.locator('[data-o4-question="numberMg"]')).toHaveCount(3);
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'open');
    const text = await report(page).innerText();
    expect(text.match(/The id "numberMg"/g) ?? []).toHaveLength(1);
    for (const words of ['Number of mg', ...GROUPS.map(([, label]) => label)])
      expect(text, words).toContain(words);
    await expect(report(page)).toContainText(said('For the form’s author:'));
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's7-screen-Ib',
  'S7-Ib: the three answered 25, 50 and 500 by keyboard: each box holds its own number; saved, three observations each under its own group; opened to edit, each shows its own number again; the second changed to 75: that one alone is replaced (S7 67; planted fault 15)',
  async ({ page }) => {
    const setup = seven(threeOf());
    const at = (id: string) => `numberMg@${id}`;
    await open(page, setup);
    const values = [25, 50, 500];
    for (const [i, [id]] of GROUPS.entries()) await typeInto(page, at(id), String(values[i]));
    for (const [i, [id]] of GROUPS.entries())
      await expect(input(page, at(id))).toHaveValue(String(values[i]));
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await state(page, 'saved');
    const sent = await sentObs(page);
    for (const [i, [, , from]] of GROUPS.entries()) {
      const group = sent.filter((o) => o.concept === raw(from).questionOptions?.concept);
      expect(group.map((g) => g.members?.map((m) => [m.concept, m.value]))).toEqual([
        [[MG, values[i]]],
      ]);
    }
    const edit = await openSaved(page, setup, await heldNow(page));
    for (const [i, [id]] of GROUPS.entries())
      await expect(input(edit, at(id))).toHaveValue(String(values[i]));
    await typeInto(edit, at('hyper'), '75');
    await save(edit);
    await expect.poll(async () => (await calls(edit, 'editEncounter')).length).toBe(1);
    const writes = JSON.stringify(await writesOfEdit(edit));
    expect(writes.match(new RegExp(MG, 'g')) ?? []).toHaveLength(1);
    expect(writes).toContain('75');
  },
);

for (const [id, words, formText, names, drawn] of [
  [
    's7-screen-Ic',
    'S7-Ic: the same form with one rule that names the id: it opens; the report names the id once, and the rule that names it',
    threeOf({ ...lifted('muac'), hide: { hideWhenExpression: 'isEmpty(numberMg)' } }),
    'Rule `isEmpty(numberMg)`',
    3,
  ],
  [
    's7-screen-Id',
    'S7-Id: two of the questions in one group: it opens, both are drawn; the report names the id once',
    onePage('one id twice in a group', [
      {
        label: 'Mental health drugs started',
        id: 'mental',
        type: 'obsGroup',
        questionOptions: {
          rendering: 'group',
          concept: raw('mentaldetailed').questionOptions?.concept,
        },
        questions: [lifted('numberMg', 'hide'), lifted('numberMg', 'hide')],
      },
    ]),
    'numberMg',
    2,
  ],
] as const)
  check(id, `${words} (S7 67)`, async ({ page }) => {
    // Changed in sprint 8 as the decisions record says of 22 Dec 2026, evening: until then each of
    // these two forms was held, with a report that named the id.
    await open(page, seven(formText));
    await expect(page.locator('[data-o4-question="numberMg"]')).toHaveCount(drawn);
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'open');
    const text = await report(page).innerText();
    expect(text.match(/The id "numberMg"/g) ?? []).toHaveLength(1);
    await expect(report(page)).toContainText(names);
  });

// ---- A drug and a problem searched for (S7 68).

const DRUG = '__pDyGDsLwx';
const PROBLEM = 'hospReason';
const SEARCHES = onePage('a drug and a problem', [
  lifted(DRUG),
  // Less its hide and its check, which name a question this form does not have.
  lifted(PROBLEM, 'hide', 'validators'),
  lifted('muac'),
]);
const CLASSES: Record<string, string> = {
  '8d490dfc-c2cc-11de-8d13-0010c6dffd0f': 'Drug',
  '8d4918b0-c2cc-11de-8d13-0010c6dffd0f': 'Diagnosis',
  '8d491a9a-c2cc-11de-8d13-0010c6dffd0f': 'Finding',
  '8d492954-c2cc-11de-8d13-0010c6dffd0f': 'Symptom',
  '8d492b2a-c2cc-11de-8d13-0010c6dffd0f': 'Symptom/Finding',
};
/** The searches made: the words, and the classes asked for by name, whichever way they are given. */
const searches = async (page: Page) =>
  (await calls(page, 'searchConcepts')).map((c) => ({
    words: String(c.args[0]).trim(),
    classes: (c.args[1] as string[]).map((k) => CLASSES[k] ?? k).sort(),
  }));
const resultsOf = (page: Page, id: string) => row(page, id).locator('[data-o4-result]');

check(
  's7-screen-Ka',
  'S7-Ka: "Other drugs:": one letter searches nothing; "asp" is one search, after the typing stops, for the class Drug alone; the two drugs are listed and no diagnosis or test of the same letters; the count is announced; one reached by Tab and chosen by Enter; axe clean (S7 68; planted fault 17)',
  async ({ page }) => {
    await open(page, seven(SEARCHES, { concepts: CONCEPTS }));
    await search(page, DRUG, 'a');
    await page.waitForTimeout(800);
    expect(await searches(page)).toEqual([]);
    await search(page, DRUG, 'asp');
    await expect(resultsOf(page, DRUG)).toHaveText(['Aspirin', 'Aspirin / dipyridamole']);
    await expect(status(page, DRUG)).toHaveAttribute('role', 'status');
    await expect(status(page, DRUG)).toContainText(/^2\b/);
    await page.waitForTimeout(800);
    expect(await searches(page)).toEqual([{ words: 'asp', classes: ['Drug'] }]);
    expect(await axeProblems(page)).toEqual([]);
    await tabTo(page, row(page, DRUG).locator(`[data-o4-result="${ASPIRIN.uuid}"]`), 6);
    await page.keyboard.press('Enter');
    await expect(chosen(page, DRUG, ASPIRIN.uuid).locator('[data-o4-chosen-name]')).toHaveText(
      'Aspirin',
    );
    await expect(removeOf(page, DRUG, ASPIRIN.uuid)).toHaveAccessibleName('Remove Aspirin');
    await expect(input(page, DRUG)).toBeFocused();
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's7-screen-Ka-words',
  'S7-Ka: "aspirin" typed and nothing chosen, saved with another answer: the words are never the answer: nothing is sent on the question’s concept (S7 68)',
  async ({ page }) => {
    await open(page, seven(SEARCHES, { concepts: CONCEPTS }));
    await typeInto(page, 'muac', '250');
    await search(page, DRUG, 'aspirin');
    await expect(resultsOf(page, DRUG)).toHaveCount(2);
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', /^(saved|saveHeld)$/);
    expect(await sentFor(page, conceptOf(DRUG))).toEqual([]);
    expect(JSON.stringify(await calls(page, 'createEncounter'))).not.toMatch(/"aspirin"/i);
  },
);

check(
  's7-screen-Kb',
  'S7-Kb: "cou" under "Reason for hospitalization:": diagnoses, findings and symptoms alone are listed, no drug and no test; one chosen with the mouse (S7 68; planted fault 17)',
  async ({ page }) => {
    await open(page, seven(SEARCHES, { concepts: CONCEPTS }));
    await search(page, PROBLEM, 'cou');
    await expect(resultsOf(page, PROBLEM)).toHaveText([
      'Cough',
      'Cough lasting more than 2 weeks',
      'Whooping cough',
    ]);
    expect(await searches(page)).toEqual([
      { words: 'cou', classes: ['Diagnosis', 'Finding', 'Symptom', 'Symptom/Finding'] },
    ]);
    await row(page, PROBLEM).locator(`[data-o4-result="${COUGH.uuid}"]`).click();
    await expect(chosen(page, PROBLEM, COUGH.uuid)).toHaveCount(1);
  },
);

for (const [id, question, words, typed] of [
  ['s7-screen-Ka-keys', DRUG, 'S7-Ka: "Other drugs:"', ['asp', 'irin']],
  ['s7-screen-Kb-keys', PROBLEM, 'S7-Kb: "Reason for hospitalization:"', ['cou', 'gh']],
] as const)
  check(
    id,
    `${words}, by keyboard: the letters typed, a result’s whole name typed, the arrows in the box and on a result, and Tab away choose nothing; Enter on a result chooses that one alone; in a fresh form a click does (section 21a, B7)`,
    async ({ page }) => {
      const drugs = question === DRUG;
      const found = CONCEPTS.filter(
        (c) => c.display.toLowerCase().includes(typed.join('')) && c.class !== 'Test',
      ).filter((c) => (c.class === 'Drug') === drugs);
      const setup = seven(SEARCHES, { concepts: CONCEPTS });
      await open(page, setup);
      await nothingUntilEnter(page, question, [...typed], found);
      const other = await page.context().newPage();
      await open(other, setup);
      await search(other, question, typed.join(''));
      await result(other, question, found[0]?.uuid ?? '').click();
      expect(await chosenIds(other, question)).toEqual([found[0]?.uuid]);
    },
  );

check(
  's7-screen-Kc',
  'S7-Kc: a drug and a problem saved, each once as a coded answer; opened to edit, each is shown by its name with no search made; the problem replaced: it alone is written, the drug is not sent again; axe clean (S7 68; planted fault 18)',
  async ({ page }) => {
    const setup = seven(SEARCHES, { concepts: CONCEPTS });
    await open(page, setup);
    await searchAndChoose(page, DRUG, 'aspirin', ASPIRIN.uuid);
    await searchAndChoose(page, PROBLEM, 'cough', COUGH.uuid);
    await save(page);
    await state(page, 'saved');
    expect(await sentFor(page, conceptOf(DRUG))).toEqual([ASPIRIN.uuid]);
    expect(await sentFor(page, conceptOf(PROBLEM))).toEqual([COUGH.uuid]);
    const edit = await openSaved(page, setup, await heldNow(page));
    const nameOf = (id: string, uuid: string) =>
      chosen(edit, id, uuid).locator('[data-o4-chosen-name]');
    await expect(nameOf(DRUG, ASPIRIN.uuid)).toHaveText('Aspirin');
    await expect(nameOf(PROBLEM, COUGH.uuid)).toHaveText('Cough');
    expect(await searches(edit)).toEqual([]);
    expect(await axeProblems(edit)).toEqual([]);
    const other = CONCEPTS.find((c) => c.display === 'Whooping cough');
    await removeOf(edit, PROBLEM, COUGH.uuid).click();
    await searchAndChoose(edit, PROBLEM, 'whooping', other?.uuid ?? '');
    await save(edit);
    await expect.poll(async () => (await calls(edit, 'editEncounter')).length).toBe(1);
    const writes = JSON.stringify(await writesOfEdit(edit));
    expect(writes).toContain(other?.uuid);
    expect(writes).not.toContain(ASPIRIN.uuid);
    expect(writes).not.toContain(conceptOf(DRUG));
  },
);

check(
  's7-screen-K-search-failed',
  'S7-Ka, section 21: the drug search finds nothing, and then cannot be read: each is said in its own words, the second with "Try again", which by keyboard searches again; no empty list stands as if it were whole; axe clean',
  async ({ page }) => {
    await open(page, seven(SEARCHES, { concepts: CONCEPTS }));
    await search(page, DRUG, 'zz');
    const list = row(page, DRUG).locator('[data-o4-list]');
    await expect(list).toHaveAttribute('data-o4-list', 'empty');
    await page.evaluate(() => {
      window.__o4.setup.fail = ['searchConcepts'];
    });
    await search(page, DRUG, 'asp');
    await expect(list).toHaveAttribute('data-o4-list', 'failed');
    await expect(resultsOf(page, DRUG)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await mend(page);
    await list.locator('[data-o4-action="tryAgain"]').focus();
    await page.keyboard.press('Enter');
    await expect(resultsOf(page, DRUG)).toHaveCount(2);
  },
);

// ---- Answers kept with the concept (S7 69).

const STAGE = '__supxnzJwL';
/** v2.1's question less its requirement, which names a question this form does not have. */
const FROM_CONCEPT = onePage('answers from the concept', [
  lifted(STAGE, 'required'),
  lifted('muac'),
]);
const STAGE_CONCEPT = conceptOf(STAGE);
const five = ['three', 'one', 'five', 'two', 'four'].map((n, i) => ({
  concept: `7e000000-0000-4000-8000-0000000000c${String(i)}`,
  label: `Made-up criterion ${n}`,
}));

check(
  's7-screen-Kd',
  'S7-Kd: a question with no answers written, whose concept has five: the five are offered in the server’s order by their names, asked for once, when the form opens; one chosen is saved; axe clean (S7 69; planted fault 19)',
  async ({ page }) => {
    await open(page, seven(FROM_CONCEPT, { conceptAnswers: { [STAGE_CONCEPT]: five } }));
    const r = row(page, STAGE);
    // Tick-boxes as the mockup draws them, or a drop-down: the row says which are offered, not how.
    const offeredIds = await r
      .locator('[data-o4-input][data-o4-answer], option')
      .evaluateAll((els) =>
        els
          .map((e) => e.getAttribute('data-o4-answer') ?? (e as HTMLOptionElement).value)
          .filter((v) => v !== ''),
      );
    expect(offeredIds).toEqual(five.map((a) => a.concept));
    for (const a of five) await expect(r).toContainText(a.label);
    const asked = await calls(page, 'conceptAnswers');
    expect(asked.map((c) => c.args[0])).toEqual([[STAGE_CONCEPT]]);
    expect(await axeProblems(page)).toEqual([]);
    await give(page, STAGE, five[1]?.concept ?? '');
    await save(page);
    await state(page, 'saved');
    expect(await sentFor(page, STAGE_CONCEPT)).toEqual([five[1]?.concept]);
  },
);

check(
  's7-screen-Ke-none',
  'S7-Ke: the concept has no answers on the server: the form opens, and the question says "This question’s answers are kept on the server, and it lists none."; axe clean (S7 69)',
  async ({ page }) => {
    await open(page, seven(FROM_CONCEPT, { conceptAnswers: { [STAGE_CONCEPT]: [] } }));
    const list = row(page, STAGE).locator('[data-o4-list]');
    await expect(list).toHaveAttribute('data-o4-list', 'empty');
    await expect(list).toHaveText(
      said('This question’s answers are kept on the server, and it lists none.'),
    );
    await expect(row(page, 'muac')).toHaveCount(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's7-screen-Ke-failed',
  'S7-Ke: the answers cannot be read: the form opens; the question says so, with "Try again", and draws no list as if it were whole; "Try again", by keyboard, brings the five; axe clean (S7 69; planted fault 19)',
  async ({ page }) => {
    await open(
      page,
      seven(FROM_CONCEPT, {
        conceptAnswers: { [STAGE_CONCEPT]: five },
        fail: ['conceptAnswers'],
      }),
    );
    const list = row(page, STAGE).locator('[data-o4-list]');
    await expect(list).toHaveAttribute('data-o4-list', 'failed');
    await expect(list).toContainText('could not be read');
    await expect(row(page, STAGE).locator('[data-o4-answer], option[value]')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await mend(page);
    await list.locator('[data-o4-action="tryAgain"]').focus();
    await page.keyboard.press('Enter');
    for (const a of five) await expect(row(page, STAGE)).toContainText(a.label);
    await expect(list).toHaveCount(0);
  },
);

// ---- A date with buttons (S7 70, its units as the owner ruled them: Review 6, item 6).

/** v2.1's return date, less the checks that name other questions, with the list given. */
const returning = (weeksList: unknown): Json => {
  const q = raw('rtc');
  return {
    ...q,
    validators: [{ type: 'date', allowFutureDates: 'true' }],
    questionOptions: { ...q.questionOptions, weeksList },
  };
};
const buttons = (page: Page) =>
  returnDate(page, 'rtc').evaluateAll((els) => els.map((e) => e.textContent.trim()));

check(
  's7-screen-Kf-days',
  'S7-Kf on v2.1’s own list: a button for each number, each saying "days" and none "weeks"; "+30 days" by keyboard sets 21 Jan 2027, 30 days after the visit; the visit’s date changed afterwards does not move it; "+15 days" is then counted from the new visit date; axe clean (S7 70 as ruled; planted fault 20)',
  async ({ page }) => {
    const numbers = raw('rtc').questionOptions?.weeksList ?? [];
    await open(page, seven(onePage('a return date in days', [returning(numbers)])));
    expect(await buttons(page)).toEqual(numbers.map((n) => `+${String(n)} days`));
    await expect(returnDate(page, 'rtc', undefined, 'weeks')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await returnDate(page, 'rtc', 30, 'days').focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'rtc')).toHaveValue('2027-01-21');
    await input(page, 'encDate').fill('2026-12-21');
    await input(page, 'encDate').blur();
    await expect(input(page, 'rtc')).toHaveValue('2027-01-21');
    await returnDate(page, 'rtc', 15, 'days').click();
    await expect(input(page, 'rtc')).toHaveValue('2027-01-05');
  },
);

check(
  's7-screen-Kf-weeks',
  'S7-Kf: a list 2, 4, 8, 12 says "weeks": "+8 weeks" sets 16 Feb 2027, 56 days after the visit, and the report says that the weeks are the project owner’s recollection (planted fault 20)',
  async ({ page }) => {
    await open(page, seven(onePage('a return date in weeks', [returning([2, 4, 8, 12])])));
    expect(await buttons(page)).toEqual(['+2 weeks', '+4 weeks', '+8 weeks', '+12 weeks']);
    await returnDate(page, 'rtc', 8, 'weeks').click();
    await expect(input(page, 'rtc')).toHaveValue('2027-02-16');
    await showReport(page);
    await expect(report(page)).toContainText(said("by the project owner's recollection"));
  },
);

check(
  's7-screen-Kf-neither',
  'S7-Kf: a list 7, 10, 21 fits neither: the form opens with no buttons, the date is entered by hand, and the report says that it was not guessed (planted fault 20)',
  async ({ page }) => {
    await open(page, seven(onePage('a return date of neither', [returning([7, 10, 21])])));
    await expect(input(page, 'rtc')).toHaveCount(1);
    await expect(returnDate(page, 'rtc')).toHaveCount(0);
    await give(page, 'rtc', '2027-01-08');
    await expect(input(page, 'rtc')).toHaveValue('2027-01-08');
    await showReport(page);
    await expect(report(page)).toContainText('fits neither days nor weeks; it was not guessed');
  },
);

check(
  's7-screen-Kf-empty',
  'S7-Kf, Q15 as mended (section 21, item 9): a list written as an empty text is no list: no buttons, the date is entered by hand, and the report has no line of it',
  async ({ page }) => {
    await open(page, seven(onePage('a return date with no list', [returning('')])));
    await expect(returnDate(page, 'rtc')).toHaveCount(0);
    await give(page, 'rtc', '2027-01-08');
    await expect(input(page, 'rtc')).toHaveValue('2027-01-08');
    await showReport(page);
    await expect(report(page)).not.toContainText(/return dates|neither days nor weeks|weeksList/);
  },
);

// ---- Help text (S7 71), "Prescribe drug" (S7 73).

check(
  's7-screen-Kg',
  'S7-Kg: v2.1’s SHIF/SHA status, which has help text: the text is on the page under the label with no pointer near it, and is read out with the question; a question with none has none; axe clean (S7 71; planted fault 21)',
  async ({ page }) => {
    // Less its hide and its check, which name a question this form does not have.
    const formText = onePage('help', [lifted('nhifStatus', 'hide', 'validators'), lifted('muac')]);
    const words = raw('nhifStatus')['questionInfo'] as string;
    await open(page, seven(formText));
    const help = row(page, 'nhifStatus').locator('[data-o4-help]');
    await expect(help).toBeVisible();
    await expect(help).toHaveText(words);
    expect(await describedBy(input(page, 'nhifStatus'))).toContain(words);
    const top = async (l: typeof help) => (await l.boundingBox())?.y ?? NaN;
    expect(await top(help)).toBeGreaterThan(
      await top(row(page, 'nhifStatus').locator('label').first()),
    );
    await expect(row(page, 'muac').locator('[data-o4-help]')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

// Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): the button, which
// could not be pressed, opens the panel; what is typed in the form is kept while it is open; its line
// and the report no longer say that it does nothing. Whom it is asked of is as it was.
check(
  's7-screen-Ki',
  'S7-Ki, changed by S8-Pa and S8-Pb: v2.1 for a man with hypertension: "Prescribe drug:" is asked, its button opens the panel the form names, a line says so, and what he had answered is kept while it is open and after; it is not asked of a man with none; the report does not say that the button is not acted on (S7 73, S8 93; planted faults 23 and s8 37)',
  async ({ page }) => {
    const DRUGS = 'drugsWorkspaceLauncher';
    const HYPERTENSION = answer('comorbidIllness', 'Hypertension');
    await open(page, { ...v21('male', '1974-03-14'), hold: ['openPanel'] });
    await expect(row(page, DRUGS)).toHaveCount(0);
    await typeInto(page, 'muac', '250');
    await give(page, 'comorbidIllness', [HYPERTENSION]);
    const button = row(page, DRUGS).locator('button[data-o4-action="prescribe"]');
    await expect(button).toHaveText('Prescribe Drug');
    await expect(button).toBeEnabled();
    await expect(row(page, DRUGS)).toContainText(/Opens the order panel over this form/);
    expect(await axeProblems(page)).toEqual([]);
    await button.click();
    await expect
      .poll(async () => (await calls(page, 'openPanel')).map((e) => e.args[0]))
      .toEqual(['add-drug-order']);
    const kept = async (): Promise<void> => {
      await expect(input(page, 'muac')).toHaveValue('250');
      await expect(
        row(page, 'comorbidIllness').locator(`[data-o4-input][data-o4-answer="${HYPERTENSION}"]`),
      ).toBeChecked();
    };
    await kept();
    await page.evaluate(() => {
      window.__o4Release('openPanel');
    });
    await expect(button).toBeVisible();
    await kept();
    await showReport(page);
    await expect(report(page)).not.toContainText('read and not acted on');
  },
);

check(
  's7-screen-Ki-nothing-sent',
  'S7-Ki: a form with the "Prescribe drug" question and one answer, saved: the answer alone is sent, and the banner counts one (S7 73; planted fault 23)',
  async ({ page }) => {
    const formText = onePage('prescribe', [
      lifted('drugsWorkspaceLauncher', 'hide'),
      lifted('muac'),
    ]);
    await open(page, seven(formText));
    await expect(row(page, 'drugsWorkspaceLauncher')).toHaveCount(1);
    await typeInto(page, 'muac', '250');
    await save(page);
    await state(page, 'saved');
    expect((await sentObs(page)).map((o) => [o.concept, o.value])).toEqual([
      [conceptOf('muac'), 250],
    ]);
    await expect(banner(page)).toContainText(/\b1 answers? recorded/);
  },
);

// ---- Sections that fold (S7 74).

const FOLDING = formOf('sections that fold', [
  {
    label: 'Questions',
    sections: [
      sectionOf('Open section', [lifted('muac')]),
      sectionOf(
        'Folded section',
        [
          { ...lifted('physical'), id: 'first' },
          { ...lifted('sexual'), id: 'second' },
          lifted('weight'),
        ],
        { isExpanded: 'false' },
      ),
    ],
  },
]);
const heading = (page: Page, label: string) =>
  section(page, label).locator('button[aria-expanded]').first();

check(
  's7-screen-Kj',
  'S7-Kj: a section opens folded or not as the form says; folded, its questions cannot be seen and its heading says that 2 need an answer; Save unfolds it, and the focus is in it; unfolded and folded again by keyboard; axe clean folded and not (S7 74; planted fault 24)',
  async ({ page }) => {
    await open(page, seven(FOLDING));
    const folded = section(page, 'Folded section');
    await expect(section(page, 'Open section')).toHaveAttribute('data-o4-folded', 'false');
    await expect(row(page, 'muac')).toBeVisible();
    await expect(folded).toHaveAttribute('data-o4-folded', 'true');
    await expect(heading(page, 'Folded section')).toHaveAttribute('aria-expanded', 'false');
    await expect(folded.locator('[data-o4-question]:visible')).toHaveCount(0);
    await expect(folded.locator('[data-o4-needs]')).toHaveAttribute('data-o4-needs', '2');
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await state(page, 'saveHeld');
    await expect(folded).toHaveAttribute('data-o4-folded', 'false');
    await expect(row(page, 'first')).toBeVisible();
    expect(await folded.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
    await heading(page, 'Folded section').focus();
    await page.keyboard.press('Enter');
    await expect(folded).toHaveAttribute('data-o4-folded', 'true');
    await expect(heading(page, 'Folded section')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(folded).toHaveAttribute('data-o4-folded', 'false');
  },
);

check(
  's7-screen-Kj-v21',
  'S7-Kj: v2.1 opened: every section drawn is unfolded, as the form says or by its saying nothing; each has a heading that folds it',
  async ({ page }) => {
    await open(page, v21('male', '1974-03-14'));
    const all = page.locator('[data-o4-section]');
    const count = await all.count();
    expect(count).toBeGreaterThan(30);
    await expect(page.locator('[data-o4-section][data-o4-folded="false"]')).toHaveCount(count);
    await expect(all.locator('button[aria-expanded="true"]')).toHaveCount(count);
  },
);

check(
  's7-screen-Kk',
  'S7-Kk: answers given in a section, which is then folded: its heading says that none needs an answer, or says nothing; saved: they are sent (planted fault 24)',
  async ({ page }) => {
    await open(page, seven(FOLDING));
    await heading(page, 'Folded section').click();
    await give(page, 'first', NO);
    await give(page, 'second', NO);
    await typeInto(page, 'weight', '61.5');
    await heading(page, 'Folded section').click();
    const folded = section(page, 'Folded section');
    await expect(folded).toHaveAttribute('data-o4-folded', 'true');
    await expect(folded.locator('[data-o4-needs]:not([data-o4-needs="0"])')).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    expect(await sentFor(page, conceptOf('weight'))).toEqual([61.5]);
    expect(await sentFor(page, conceptOf('physical'))).toEqual([NO]);
  },
);

// ---- Two questions that set one detail of the person (S7 75).

const PICK_UP = 'pickUpPoint';
const CLINIC = 'transfered_out_to_ampath';
const WARD = 'location-made-up-2';
const HERE = 'location-made-up-1';
/** The two questions of v2.1, less the hides that name questions this form does not have. */
const TWO = onePage('two places for one detail', [
  lifted(PICK_UP, 'hide', 'validators'),
  lifted(CLINIC, 'hide'),
  lifted('muac'),
]);

check(
  's7-screen-Kl',
  'S7-Kl: the pick-up point and the clinic, both shown, hold different places: Save is refused at the second, in words that name both questions; nothing is sent for the visit or the person; made the same, it saves, and the person’s clinic is written once; axe clean (S7 75; planted fault 25)',
  async ({ page }) => {
    await open(page, seven(TWO));
    await typeInto(page, 'muac', '250');
    await input(page, PICK_UP).selectOption(HERE);
    await input(page, CLINIC).selectOption(WARD);
    await save(page);
    await state(page, 'saveHeld');
    const at = row(page, CLINIC).locator('[data-o4-refusal~="twoPlacesOneDetail"]');
    await expect(at).toContainText(labelOf(PICK_UP).replace(/:$/, ''));
    await expect(at.or(banner(page)).first()).toBeVisible();
    await expect(panel(page)).toContainText(labelOf(CLINIC).replace(/:$/, ''));
    await expect(refusal(page, PICK_UP)).toHaveCount(0);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await calls(page, 'saveDetails')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
    await input(page, CLINIC).selectOption(HERE);
    await save(page);
    await state(page, 'saved');
    const sent = (await calls(page, 'saveDetails')).map((c) => c.args[1]);
    expect(sent).toEqual([
      [{ attributeType: raw(CLINIC).questionOptions?.['attributeType' as never], value: HERE }],
    ]);
  },
);

// ---- The announcer: a new kind says no more than the old ones.

check(
  's7-screen-K-announced',
  'S7-Ka, section 21 ("the count announced"): the drug search’s count is in one status region, and removing the drug by keyboard puts the focus in the box and says "Aspirin removed"',
  async ({ page }) => {
    await open(page, seven(SEARCHES, { concepts: CONCEPTS }));
    await searchAndChoose(page, DRUG, 'aspirin', ASPIRIN.uuid);
    await removeOf(page, DRUG, ASPIRIN.uuid).focus();
    await page.keyboard.press('Enter');
    await expect(chosen(page, DRUG)).toHaveCount(0);
    await expect(input(page, DRUG)).toBeFocused();
    await expect(announced(page)).toContainText('Aspirin removed');
  },
);
