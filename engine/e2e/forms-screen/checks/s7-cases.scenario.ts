// Sprint 7 on the screen: AMPATH's adult HIV return form v2.1 filled for the six made-up patients of
// part 4 of specs/o4-forms-s7-amendment.md, step by step; cases 3 and 6 saved, read back and opened
// to edit; how fast it answers (S7-Zb to Zd); and the report's lines on the rules that look wrong
// (the mockups S7 70 to 72, 76, 77 and 79). Written by session 7E from those, section 21 of the
// design note and AMPATH's form file alone; the screen's code is not read. Nobody here is real.
//
// Where a rule looks clinically wrong the check holds what AMPATH wrote: it is not a judgement that
// the rule is right, and it waits on the project owner (part 0b of the amendment, item 3).
import { expect, test, type Page } from '@playwright/test';
import { choose } from '../support/made-up.js';
import { banner, chosen, said } from '../support/s6.js';
import {
  A,
  B,
  CASE_3,
  CASE_6,
  D,
  E,
  F,
  KIND_380D,
  NO,
  PATIENT_C,
  PLAINLY,
  V21,
  YES,
  answer,
  conceptOf,
  give,
  giveAll,
  giveWhatIsAsked,
  heldNow,
  labelOf,
  openSaved,
  raw,
  refusal,
  report,
  returnDate,
  save,
  sentFor,
  sentObs,
  showReport,
  state,
  tag,
  v21,
  visitOf,
  warning,
  withObs,
  writesOfEdit,
} from '../support/s7.js';
import {
  PIECE,
  axeProblems,
  calls,
  drawnIds,
  input,
  leave,
  open,
  row,
  sentPlan,
  tabTo,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, async ({ page }) => {
    test.setTimeout(120_000); // a form of 346 questions, filled by hand
    await body({ page });
  });
}
const shown = (page: Page, ...ids: string[]) =>
  Promise.all(ids.map((id) => expect(row(page, id), `${id} is asked`).toHaveCount(1)));
const notShown = (page: Page, ...ids: string[]) =>
  Promise.all(ids.map((id) => expect(row(page, id), `${id} is not asked`).toHaveCount(0)));
/** Asked, and marked as required as soon as it is asked (section 21, S7-H1 step 1). */
async function required(page: Page, ...ids: string[]): Promise<void> {
  await shown(page, ...ids);
  for (const id of ids) await expect(tag(page, id, 'required'), `${id} required`).toHaveCount(1);
}
const refuse = async (page: Page): Promise<void> => {
  await save(page);
  await state(page, 'saveHeld');
};
const notSent = async (page: Page): Promise<void> => {
  expect(await calls(page, 'createEncounter')).toEqual([]);
};
const pickOne = (page: Page, id: string, label: string) => choose(page, id, answer(id, label));

/** The questions v2.1 hides from a man, by its own rules. */
const FOR_WOMEN = (() => {
  const ids: string[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) for (const v of value) walk(v);
    else if (value !== null && typeof value === 'object') {
      const q = value as { id?: string; hide?: { hideWhenExpression?: string } };
      if (q.id && /^\s*sex !== 'F'/.test(q.hide?.hideWhenExpression ?? '')) ids.push(q.id);
      for (const v of Object.values(value)) walk(v);
    }
  };
  walk(JSON.parse(V21));
  return ids;
})();

// ---- S7-H1. A late return.

const LATE = 'Patient visit marked as unscheduled. Please provide the scheduled date.';
check(
  's7-screen-H1',
  'S7-H1: a man of 41, an unscheduled late visit: the scheduled date is asked and marked required at once; empty at Save it is refused in AMPATH’s words and nothing is sent; dated, then "Scheduled visit": it is not asked, and asked again it is empty; no question for women is asked anywhere; axe clean',
  async ({ page }) => {
    await open(page, v21(A.sex, A.born));
    await notShown(page, 'actualDate');
    await pickOne(page, 'scheduledVisit', 'Unscheduled visit late');
    await required(page, 'actualDate');
    await refuse(page);
    await expect(refusal(page, 'actualDate')).toContainText(LATE);
    await notSent(page);
    expect(await axeProblems(page)).toEqual([]);
    await give(page, 'actualDate', '2026-12-08');
    await expect(refusal(page, 'actualDate')).toHaveCount(0);
    await pickOne(page, 'scheduledVisit', 'Scheduled visit');
    await notShown(page, 'actualDate');
    await pickOne(page, 'scheduledVisit', 'Unscheduled visit late');
    await expect(input(page, 'actualDate')).toHaveValue('');
    for (const id of ['noPregnancy', 'menStatus', 'lmpDate1', 'pregnant', 'fpMethod'])
      expect(FOR_WOMEN).toContain(id); // the list read from the form is not an empty one
    expect((await drawnIds(page)).filter((id) => FOR_WOMEN.includes(id))).toEqual([]);
  },
);

check(
  's7-screen-H1-keyboard',
  'S7-H1 by the keyboard alone: Tab to "Was this visit scheduled?", its answer typed, Tab to the date, its digits typed; the focus is never lost',
  async ({ page }) => {
    await open(page, v21(A.sex, A.born));
    await tabTo(page, input(page, 'scheduledVisit'));
    await page.keyboard.type('Unscheduled visit late');
    await expect(input(page, 'scheduledVisit')).toHaveValue(
      answer('scheduledVisit', 'Unscheduled visit late'),
    );
    await required(page, 'actualDate');
    await tabTo(page, input(page, 'actualDate'), 3);
    await page.keyboard.type('12082026');
    await expect(input(page, 'actualDate')).toHaveValue('2026-12-08');
    await leave(page, input(page, 'actualDate'));
    expect(
      await page.evaluate(() => document.activeElement?.closest('[data-o4-form]') !== null),
    ).toBe(true);
    await expect(refusal(page, 'actualDate')).toHaveCount(0);
  },
);

// ---- S7-H2. A positive TB screen.

check(
  's7-screen-H2-screen',
  'S7-H2, step 1: a woman of 29 with a cough and night sweats: the chest x-ray question is asked and required, and refused empty; "Yes" warns to order it, and does not refuse',
  async ({ page }) => {
    await open(page, v21(B.sex, B.born));
    await give(page, 'onTbTreatment', NO);
    await give(page, 'tbSymptoms', [
      answer('tbSymptoms', 'Cough of any duration'),
      answer('tbSymptoms', 'Drenching night sweats'),
    ]);
    await required(page, 'xrayService');
    await refuse(page);
    await expect(refusal(page, 'xrayService')).toContainText(
      'Patient has been marked as having TB symptoms. This question is required.',
    );
    await choose(page, 'xrayService', YES);
    await expect(warning(page, 'xrayService')).toContainText(
      'Please order chest xray imaging for the client under the test orders section.',
    );
    await expect(refusal(page, 'xrayService')).toHaveCount(0);
    await notSent(page);
  },
);

check(
  's7-screen-H2-status',
  'S7-H2, steps 3 and 4: "TB status" is required, not set from the symptoms, and takes "Presumed TB", which stays when her weight is changed; on TB treatment the symptoms are not asked and the status is calculated "On TB treatment" and marked so; off it again, the calculated value does not stay as hers; axe clean (S7 76)',
  async ({ page }) => {
    await open(page, v21(B.sex, B.born));
    await give(page, 'onTbTreatment', NO);
    await give(page, 'tbSymptoms', [answer('tbSymptoms', 'Cough of any duration')]);
    await required(page, 'tbstatus');
    await expect(input(page, 'tbstatus')).toHaveValue('');
    await pickOne(page, 'tbstatus', 'Presumed TB');
    await typeInto(page, 'weight', '61');
    await expect(input(page, 'tbstatus')).toHaveValue(answer('tbstatus', 'Presumed TB'));
    await expect(tag(page, 'tbstatus', 'calculated')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await give(page, 'onTbTreatment', YES);
    await notShown(page, 'tbSymptoms');
    await expect(tag(page, 'tbstatus', 'calculated')).toHaveCount(1);
    await expect(row(page, 'tbstatus')).toHaveAttribute('data-o4-calculated', 'value');
    await expect(input(page, 'tbstatus')).toHaveValue('On TB treatment');
    expect(await axeProblems(page)).toEqual([]);
    await give(page, 'onTbTreatment', NO);
    await expect(tag(page, 'tbstatus', 'calculated')).toHaveCount(0);
    await expect(input(page, 'tbstatus')).not.toHaveValue(answer('tbstatus', 'On TB treatment'));
  },
);

// ---- S7-H3. A change of regimen after treatment failure.

const FOUR_ASKED = ['forget', 'notKeen', 'feelWorse', 'feelBetter'];
const FOUR_MORE = ['difficultyRemembering', 'underPressure', 'symptomControl', 'medicineYesterday'];

check(
  's7-screen-H3-adherence',
  'S7-H3, step 1, and S7-Kh: a man of 52 on ART: the four adherence questions are asked and required; 1, 1, 1, 0: the total 3, marked calculated, the rating "Poor", marked "shown, not saved"; the four further questions are then asked and required; axe clean (S7 72)',
  async ({ page }) => {
    await open(page, v21(PATIENT_C.sex, PATIENT_C.born));
    await notShown(page, ...FOUR_ASKED, ...FOUR_MORE);
    await choose(page, 'onArt', YES);
    await required(page, ...FOUR_ASKED);
    await notShown(page, ...FOUR_MORE);
    for (const [i, id] of FOUR_ASKED.entries()) await typeInto(page, id, i < 3 ? '1' : '0');
    await expect(input(page, 'moriskyScore4')).toHaveValue('3');
    await expect(tag(page, 'moriskyScore4', 'calculated')).toHaveCount(1);
    await expect(tag(page, 'moriskyScore4', 'notSaved')).toHaveCount(0);
    await expect(input(page, 'scoreMo4')).toHaveValue('Poor');
    await expect(tag(page, 'scoreMo4', 'notSaved')).toHaveText('shown, not saved');
    await required(page, ...FOUR_MORE);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's7-screen-H3-plan',
  'S7-H3, steps 2 and 3: "Start ARVs" is refused for a man on ART; "Change regimen": the reason and the new regimen are asked and required, and the reason for starting is not asked; Dolutegravir 50mg: its indication is asked and required',
  async ({ page }) => {
    await open(page, v21(PATIENT_C.sex, PATIENT_C.born));
    await choose(page, 'onArt', YES);
    await notShown(page, 'arvChangeReason', 'artStartedAdult', 'dtgIndication');
    await pickOne(page, 'arvPlan', 'Start ARVs');
    await refuse(page);
    await expect(refusal(page, 'arvPlan')).toContainText(
      'Patient marked as on ART in ART History section.',
    );
    await pickOne(page, 'arvPlan', 'Change regimen');
    await expect(refusal(page, 'arvPlan')).toHaveCount(0);
    await required(page, 'arvChangeReason', 'artStartedAdult');
    await notShown(page, 'arvStartReason', 'dtgIndication');
    await give(page, 'arvChangeReason', [answer('arvChangeReason', 'Virologic failure')]);
    await expect(refusal(page, 'arvChangeReason')).toHaveCount(0);
    await give(page, 'artStartedAdult', [answer('artStartedAdult', 'Dolutegravir 50mg')]);
    await required(page, 'dtgIndication');
  },
);

check(
  's7-screen-H3-viral-load',
  'S7-H3, steps 5 and 6: before a test is ordered nothing on the form says that a viral load is due; "Viral load" ordered: its justification is asked and required, and empty at Save it says "Viral load required."; "Follow up VL": its category is asked and required',
  async ({ page }) => {
    await open(page, v21(PATIENT_C.sex, PATIENT_C.born));
    await notShown(page, 'vljust', 'followupCategory');
    await expect(page.locator('[data-o4-form]')).not.toContainText(
      /viral load (is|was) due|due for/i,
    );
    await give(page, 'order1', [answer('order1', 'Viral load')]);
    await expect(chosen(page, 'order1', answer('order1', 'Viral load'))).toHaveCount(1);
    await required(page, 'vljust');
    await refuse(page);
    await expect(refusal(page, 'vljust')).toContainText('Viral load required.');
    await pickOne(page, 'vljust', 'Follow up VL');
    await required(page, 'followupCategory');
    await pickOne(page, 'followupCategory', 'Confirmation of treatment failure');
    await expect(refusal(page, 'followupCategory')).toHaveCount(0);
    await expect(page.locator('[data-o4-alert-text]')).toHaveCount(0);
  },
);

check(
  's7-screen-H3-saved',
  'S7-H3, steps 7 to 9: the whole form filled, "+15 days" pressed (6 Jan 2027), saved in one request: each answer once, the viral load ordered once, the rating not at all; opened to edit it holds the same; the indication changed: that answer alone is written, no order and nothing else (S7 70 as ruled, S7 72; planted faults 20 and 22)',
  async ({ page }) => {
    const setup = v21(PATIENT_C.sex, PATIENT_C.born);
    await open(page, setup);
    await giveAll(page, { ...PLAINLY, ...CASE_3 });
    await returnDate(page, 'rtc', 15, 'days').click();
    await expect(input(page, 'rtc')).toHaveValue('2027-01-06');
    await save(page);
    await state(page, 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    const all = { ...PLAINLY, ...CASE_3, rtc: '2027-01-06', moriskyScore4: 3, moriskyScore: 3 };
    const sent = await sentObs(page);
    for (const [id, value] of Object.entries(all)) {
      if (id === 'finalDiagnosisId' || id === 'order1') continue;
      const values = sent.filter((o) => o.path === `o4-forms-${id}`).map((o) => o.value);
      expect(values, id).toEqual(Array.isArray(value) ? value : [value]);
    }
    expect(sent.map((o) => o.path)).not.toContain('o4-forms-scoreMo4');
    expect(sent.map((o) => o.value)).not.toContain('Poor');
    const plan = await sentPlan(page);
    expect((plan?.['orders'] as { concept: string }[]).map((o) => o.concept)).toEqual([
      answer('order1', 'Viral load'),
    ]);
    const before = await heldNow(page);
    const OTHER = answer('dtgIndication', 'Constructive regimen');
    const edit = await openSaved(page, setup, before, {
      savedAfterEdit: withObs(before, conceptOf('dtgIndication'), { value: OTHER }),
    });
    for (const id of ['arvPlan', 'dtgIndication', 'vljust', 'tbstatus'])
      await expect(input(edit, id), id).toHaveValue(String({ ...PLAINLY, ...CASE_3 }[id]));
    await expect(input(edit, 'rtc')).toHaveValue('2027-01-06');
    await expect(input(edit, 'scoreMo4')).toHaveValue('Poor');
    await expect(chosen(edit, 'order1', answer('order1', 'Viral load'))).toHaveCount(1);
    await choose(edit, 'dtgIndication', OTHER);
    await save(edit);
    await state(edit, 'editSaved');
    const writes = await writesOfEdit(edit);
    expect(writes).not.toHaveProperty('orders');
    expect(writes).not.toHaveProperty('diagnoses');
    const text = JSON.stringify(writes);
    expect(text).toContain(OTHER);
    const others = Object.keys(all).filter((id) => id !== 'dtgIndication');
    expect(others.filter((id) => text.includes(`"o4-forms-${id}"`))).toEqual([]);
  },
);

// ---- S7-H4. A pregnancy.

check(
  's7-screen-H4',
  'S7-H4, steps 1 to 4: a woman of 33: "Menstruating" asks for the LMP and requires it; 13 Oct 2026 with no pregnancy status is refused; "Pregnant": the EDD is asked, required, calculated 20 Jul 2027; "Not pregnant": the reason is, and the EDD is not; "Postmenopausal": neither the LMP nor the pregnancy status',
  async ({ page }) => {
    await open(page, v21(D.sex, D.born));
    await pickOne(page, 'menStatus', 'Menstruating');
    await required(page, 'lmpDate1');
    await refuse(page);
    await expect(refusal(page, 'lmpDate1')).toContainText(
      'Patient is menstruating. Please provide LMP.',
    );
    await give(page, 'lmpDate1', '2026-10-13');
    await expect(refusal(page, 'lmpDate1')).toHaveCount(0);
    await expect(refusal(page, 'pregnant')).toContainText(
      "Last LMP is greater than 35 days. Please indicate patient's pregnancy status.",
    );
    await notShown(page, 'delDate', 'reasonNotPreg');
    await pickOne(page, 'pregnant', 'Pregnant');
    await required(page, 'delDate');
    await expect(input(page, 'delDate')).toHaveValue('2027-07-20');
    await expect(tag(page, 'delDate', 'calculated')).toHaveCount(1);
    await pickOne(page, 'pregnant', 'Not pregnant');
    await required(page, 'reasonNotPreg');
    await notShown(page, 'delDate');
    await notSent(page);
    await pickOne(page, 'menStatus', 'Postmenopausal');
    await notShown(page, 'lmpDate1', 'pregnant', 'delDate', 'reasonNotPreg');
  },
);

check(
  's7-screen-H4-edd',
  'S7-H4, step 5, the half that can be done on the screen: with no LMP asked for ("Amenorrhea"), nothing is calculated and the EDD is typed: 1 Dec 2026, already past, is taken. As AMPATH wrote it; looks wrong; waiting on the project owner',
  async ({ page }) => {
    await open(page, v21(D.sex, D.born));
    await pickOne(page, 'menStatus', 'Amenorrhea');
    await notShown(page, 'lmpDate1');
    await pickOne(page, 'pregnant', 'Pregnant');
    await give(page, 'delDate', '2026-12-01');
    await expect(input(page, 'delDate')).toHaveValue('2026-12-01');
    await refuse(page);
    await expect(refusal(page, 'delDate')).toHaveCount(0);
  },
);

// ---- S7-H5. A cryptococcal antigen result.

check(
  's7-screen-H5',
  'S7-H5: a man of 38: "Blood CrAg" "Negative" warns of fluconazole prophylaxis and "Positive" says nothing: as AMPATH wrote it; looks wrong; waiting on the project owner. "CSF CrAg" "Positive" warns to treat, "Negative" does not; axe clean',
  async ({ page }) => {
    const words = (id: string) => (raw(id)['alert'] as { message: string }).message;
    await open(page, v21(E.sex, E.born));
    await pickOne(page, 'cragTest', 'Negative');
    await expect(warning(page, 'cragTest')).toContainText(words('cragTest'));
    expect(words('cragTest')).toMatch(/fluconazole prophylaxis/);
    expect(await axeProblems(page)).toEqual([]);
    await pickOne(page, 'cragTest', 'Positive');
    await expect(warning(page, 'cragTest')).toHaveCount(0);
    await pickOne(page, 'csfTest', 'Positive');
    await expect(warning(page, 'csfTest')).toContainText(
      'Please initiate the patient on crypto meningitis treatment',
    );
    await pickOne(page, 'csfTest', 'Negative');
    await expect(warning(page, 'csfTest')).toHaveCount(0);
  },
);

// ---- S7-H6. A transfer out.

const CLINIC = 'transfered_out_to_ampath';
const WARD = 'location-made-up-2';
const CLINIC_TYPE = '8d87236c-c2cc-11de-8d13-0010c6dffd0f';

check(
  's7-screen-H6-asked',
  'S7-H6, steps 1 and 3: a woman of 46: "AMPATH" asks for a place from the list, "Non-AMPATH" for a text instead, "MCH" for neither; the categorization is required; "Return to clinic date" left empty is refused though she is transferred out: as AMPATH wrote it; looks wrong; waiting on the project owner',
  async ({ page }) => {
    const TEXT = 'transfered_out_to_non_ampath';
    await open(page, v21(F.sex, F.born));
    await notShown(page, CLINIC, TEXT);
    await pickOne(page, 'transferOut', 'AMPATH');
    await shown(page, CLINIC);
    await notShown(page, TEXT);
    await expect(input(page, CLINIC).locator(`option[value="${WARD}"]`)).toHaveText('Made-up Ward');
    await pickOne(page, 'transferOut', 'Non-AMPATH');
    await shown(page, TEXT);
    await notShown(page, CLINIC);
    await pickOne(page, 'transferOut', 'MCH');
    await notShown(page, CLINIC, TEXT);
    await required(page, 'establishCategory', 'rtc');
    await pickOne(page, 'transferOut', 'AMPATH');
    await refuse(page);
    await expect(refusal(page, 'establishCategory')).toHaveCount(1);
    await expect(refusal(page, 'rtc')).toContainText(labelOf('rtc'));
    await notSent(page);
  },
);

/** In a visit of the kind 380d79a7, once "DSD plan" says "Continue in DSD": the pick-up point. */
const PICK_UP: Record<string, string> = {
  dcCarePlan: answer('dcCarePlan', 'Continue in DSD'),
  deliveryModel: answer('deliveryModel', 'Community'),
  communityModel: answer('communityModel', 'CPM-Community pharmacy model'),
  EligibleDelivery: NO,
  pickUpPoint: 'location-made-up-1',
};

check(
  's7-screen-H6-two-places',
  'S7-H6, steps 2 and 6, in a visit of the kind 380d79a7 (v2.1 asks how she collects her medicines in the kinds it names, and in no other): "Established" opens those questions; the pick-up point and the clinic hold different places: refused at the second, naming both; nothing is sent (S7 75; planted fault 25)',
  async ({ page }) => {
    await open(page, { ...v21(F.sex, F.born), ...visitOf(KIND_380D) });
    await give(page, 'dcCarePlan', PICK_UP['dcCarePlan'] ?? '');
    await notShown(page, 'deliveryModel');
    await giveWhatIsAsked(page, { ...PLAINLY, ...CASE_6 });
    await required(page, 'deliveryModel');
    await giveAll(page, { ...PICK_UP, [CLINIC]: WARD });
    await give(page, 'rtc', '2027-01-20');
    await refuse(page);
    const at = row(page, CLINIC).locator('[data-o4-refusal~="twoPlacesOneDetail"]');
    await expect(at).toContainText(labelOf('pickUpPoint').replace(/:$/, ''));
    await notSent(page);
    expect(await calls(page, 'saveDetails')).toEqual([]);
  },
);

check(
  's7-screen-H6-saved',
  'S7-H6, steps 4 and 5: transferred to an AMPATH clinic: the visit saved in one request, then the person’s clinic once, and the banner says that the patient’s record was updated; opened to edit, the place is the record’s of now and marked so; saved unchanged: no request, for the visit or the person',
  async ({ page }) => {
    const setup = v21(F.sex, F.born);
    await open(page, setup);
    await giveAll(page, { ...PLAINLY, ...CASE_6, [CLINIC]: WARD });
    await notShown(page, 'pickUpPoint');
    await give(page, 'rtc', '2027-01-20');
    await save(page);
    await state(page, 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    expect((await calls(page, 'saveDetails')).map((c) => c.args[1])).toEqual([
      [{ attributeType: CLINIC_TYPE, value: WARD }],
    ]);
    expect(JSON.stringify(await sentObs(page))).not.toContain(WARD);
    expect(await sentFor(page, conceptOf('transferOut'))).toEqual([
      answer('transferOut', 'AMPATH'),
    ]);
    await expect(banner(page)).toContainText(said('The patient’s record was updated'));
    const edit = await openSaved(page, setup, await heldNow(page), {
      details: { [CLINIC_TYPE]: { value: WARD, display: 'Made-up Ward' } },
    });
    await expect(input(edit, CLINIC)).toHaveValue(WARD);
    await expect(row(edit, CLINIC).locator('[data-o4-from-record]')).toContainText(
      said('From the patient’s record'),
    );
    expect(await axeProblems(edit)).toEqual([]);
    await save(edit);
    await state(edit, 'nothingChanged');
    expect(await calls(edit, 'editEncounter')).toEqual([]);
    expect(await calls(edit, 'saveDetails')).toEqual([]);
  },
);

// ---- The rules that look wrong, in the report (S7 79).

check(
  's7-screen-79',
  'S7 79; S7-H4 step 5, S7-H5 step 1, S7-H6 step 3: v2.1’s report says of each of the three rules, by its question: as AMPATH wrote it; looks wrong; waiting on the project owner; axe clean',
  async ({ page }) => {
    await open(page, v21(E.sex, E.born));
    await showReport(page);
    const text = (await report(page).innerText()).replace(/\s+/g, ' ');
    const each = /as AMPATH wrote it[.;,] *looks wrong[.;,] *waiting on the project owner/gi;
    expect(text.match(each) ?? []).toHaveLength(3);
    for (const id of ['cragTest', 'delDate', 'rtc'])
      expect(text, id).toContain(labelOf(id).replace(/:$/, ''));
    expect(await axeProblems(page)).toEqual([]);
  },
);

// ---- How fast.

check(
  's7-screen-Zb',
  'S7-Zb: v2.1: a letter typed in the clinical notes is on the screen, and the questions that hang on "Is the patient on ART?" are asked or gone, each within 200 ms at the slowest of twenty tries; the times are printed (planted fault 33)',
  async ({ page }) => {
    await open(page, v21(PATIENT_C.sex, PATIENT_C.born));
    await page.evaluate(() => {
      const w = window as unknown as { __times: number[] };
      w.__times = [];
      const painted = (from: number, done: () => boolean): void => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            if (done()) w.__times.push(performance.now() - from);
            else painted(from, done);
          }, 0);
        });
      };
      document.addEventListener(
        'keydown',
        (e) => {
          const box = e.target as HTMLTextAreaElement;
          const length = box.value.length;
          painted(performance.now(), () => box.value.length > length);
        },
        true,
      );
      document.addEventListener(
        'change',
        (e) => {
          const on = (e.target as HTMLSelectElement).selectedOptions[0]?.textContent === 'Yes';
          const asked = () => document.querySelector('[data-o4-question="forget"]') !== null;
          painted(performance.now(), () => asked() === on);
        },
        true,
      );
    });
    const times = async (n: number): Promise<number[]> => {
      const read = () =>
        page.evaluate(() => (window as unknown as { __times: number[] }).__times.map(Math.round));
      await expect.poll(async () => (await read()).length).toBe(n);
      return (await read()).sort((a, b) => a - b);
    };
    const reset = () =>
      page.evaluate(() => {
        (window as unknown as { __times: number[] }).__times = [];
      });
    const notes = input(page, 'assNote');
    await notes.focus();
    for (let i = 1; i <= 20; i++) {
      await page.keyboard.press('a');
      await times(i);
    }
    const letters = await times(20);
    await expect(notes).toHaveValue('a'.repeat(20));
    await reset();
    for (let i = 1; i <= 20; i++) {
      await input(page, 'onArt').selectOption(i % 2 ? YES : NO);
      await times(i);
    }
    const answers = await times(20);
    console.log(
      `s7-screen-Zb: a letter, middle ${String(letters[10])} ms, slowest ${String(letters[19])} ms; an answer, middle ${String(answers[10])} ms, slowest ${String(answers[19])} ms`,
    );
    expect(letters[19]).toBeLessThanOrEqual(200);
    expect(answers[19]).toBeLessThanOrEqual(200);
  },
);

check(
  's7-screen-Zc',
  'S7-Zc: v2.1 opened for a new visit, the calls answering at once: a question of the first page can be typed in within 2 seconds of the page’s start; the time is printed',
  async ({ page }) => {
    const setup = v21(PATIENT_C.sex, PATIENT_C.born);
    await open(page, setup); // the page's own files compiled and kept
    const again = await page.context().newPage();
    await again.addInitScript(() => {
      const look = (): void => {
        if (document.querySelector('[data-o4-form-state="open"] [data-o4-question] input'))
          (window as unknown as { __openAt: number }).__openAt = performance.now();
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await open(again, setup);
    const at = await again.evaluate(() => (window as unknown as { __openAt: number }).__openAt);
    console.log(`s7-screen-Zc: v2.1 can be typed in after ${String(Math.round(at))} ms`);
    await give(again, 'scheduledVisit', answer('scheduledVisit', 'Scheduled visit'));
    expect(at).toBeLessThanOrEqual(2000);
  },
);

check(
  's7-screen-Zd',
  'S7-Zd: a filled v2.1, Save pressed: "Saving…" at once; pressed again, by mouse and by keyboard, while the first is on its way: one request; taken by the server and not yet read back, nothing says "saved"; read back, it does; axe clean while saving (S7 77; planted fault 34)',
  async ({ page }) => {
    await open(page, {
      ...v21(F.sex, F.born),
      hold: ['createEncounter', 'readEncounter'],
    });
    await giveAll(page, { ...PLAINLY, ...CASE_6, transferOut: answer('transferOut', 'MCH') });
    await give(page, 'rtc', '2027-01-20');
    await save(page);
    await state(page, 'saving');
    await expect(page.locator('[data-o4-form]')).toContainText('Saving');
    expect(await axeProblems(page)).toEqual([]);
    await page.locator('[data-o4-action="save"]').click({ force: true });
    await page.locator('[data-o4-action="save"]').focus();
    await page.keyboard.press('Enter');
    await page.evaluate(() => {
      window.__o4Release('createEncounter');
    });
    await expect.poll(async () => (await calls(page, 'readEncounter')).length).toBe(1);
    await expect(page.locator('[data-o4-banner="saved"]')).toHaveCount(0);
    await state(page, 'saving');
    await page.evaluate(() => {
      window.__o4Release('readEncounter');
    });
    await state(page, 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
  },
);
