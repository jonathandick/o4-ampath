// Test orders at the core (specs/o4-forms-s6-amendment.md, S6-Oa to S6-On, K2, K6, K7 and part 5's
// two cases, as mended in part 0a; the design note, section 20, item 3).
// Written by session 6D from those two alone; the engine's code was not read. "Lab" is POC Lab
// Order v1.3. No backend here. Everything is pending until item 3 is built, but for the one check
// that Lab opens as part 5 counts it.
import { describe, expect, test } from 'vitest';
import { allQuestions, marks, readFile } from '../support/forms.js';
import {
  CARE_SETTING,
  CD4,
  CREATININE,
  HPV,
  LAB,
  LAB_ENC,
  OTHER_PROVIDER,
  PROVIDER,
  VIRAL_LOAD,
  WOMAN_A,
  WOMAN_B,
  changed,
  choice,
  differencesOf,
  editOf,
  edited,
  engine,
  fill,
  held6,
  heldOrder,
  inShort,
  labJson,
  labModel,
  openForm,
  planOf,
  planned6,
  rawIn,
  shownIds,
  stopsOf,
  type Answers,
  type Edit6,
  type EditResult6,
  type Held6,
  type HeldOrder,
  type Json,
  type Plan6,
  type Work,
} from '../support/s6.js';

/** Lab's own tests, in the form's order, each once. */
const TESTS = [
  ...new Set(rawIn(labJson, 'order1').questionOptions?.selectableOrders?.map((t) => t.concept)),
];
const GROUPS = ['__2GLnxDFsx', 'entryPointD'];
const PCR = choice(labJson, 'order1', 'HIV DNA PCR');
/** A viral load with what the form then asks of it. */
const WITH_VL: Answers = {
  vljust: choice(labJson, 'vljust', 'Follow up VL'),
  followupCategory: choice(labJson, 'followupCategory', 'Routine VL'),
};
const TWO_TESTS: Answers = { ...LAB_ENC, order1: [VIRAL_LOAD, CREATININE] };
const labFilled = (): Work => fill(labModel(), [TWO_TESTS, WITH_VL]);
const order = (concept: string, orderer = PROVIDER): Json => ({
  question: 'order1',
  concept,
  type: 'testorder',
  careSetting: CARE_SETTING,
  orderer,
});
const labEdit = (held: Held6, sets: Answers[], model = labModel()): EditResult6 =>
  editOf(model, held, sets, { enc: LAB_ENC }).result;
const labEdited = (held: Held6, sets: Answers[], model = labModel()): Edit6 =>
  edited({ result: labEdit(held, sets, model) });
const heldOf = (held: Held6, concept: string): HeldOrder => {
  const o = held.orders?.find((x) => x.concept === concept);
  if (!o) throw new Error(`no held order of ${concept}`);
  return o;
};

describe('the order question read', () => {
  test(
    's6-Oa-model: 39 tests in the form’s order, Potassium once and reported; type and care setting (K6, K7)',
    marks('s6-Oa-model'),
    () => {
      const x = allQuestions(labModel()).find((one) => one.id === 'order1');
      expect([x?.save, x?.valueType]).toEqual(['testOrder', 'codedList']);
      expect(TESTS).toHaveLength(39);
      expect(x?.answers.map((a) => a.concept)).toEqual(TESTS);
      expect(x?.answers[0]?.label).toBe('Viral load');
      expect(x?.settings).toMatchObject({ orderType: 'testorder', careSetting: CARE_SETTING });
      const { report } = readFile(LAB);
      expect(report.held).toEqual([]);
      const twice = report.reported.filter((f) => f.where.question === 'order1');
      expect(twice.map((f) => f.what).join(' ')).toMatch(/Potassium/);
    },
  );

  test(
    's6-Om: two order questions that list the same test: chosen in one only',
    marks('s6-Om'),
    () => {
      const model = openForm(
        'Lab with a second order question',
        changed(labJson, (f) => {
          const second = structuredClone(rawIn(f, 'order1')) as Json;
          second['id'] = 'order2';
          const group = rawIn(f, '__2GLnxDFsx') as unknown as { questions: Json[] };
          group.questions.push(second);
        }),
      );
      const { state } = fill(model, [{ ...TWO_TESTS, order2: [CD4] }]);
      const notOffered = (id: string): string[] =>
        (state.questions.find((x) => x.id === id) as { notOffered?: string[] }).notOffered ?? [];
      expect([...notOffered('order1')].sort()).toEqual([CD4]);
      expect([...notOffered('order2')].sort()).toEqual([VIRAL_LOAD, CREATININE].sort());
      // On an edit a test both list goes to the first, in the form's order.
      const held = held6(planned6(fill(model, [{ ...TWO_TESTS, ...WITH_VL }, WITH_VL])));
      const answers = engine.readAnswers(model, held);
      expect(answers['order1']).toEqual([VIRAL_LOAD, CREATININE]);
      expect(answers['order2'] ?? []).toEqual([]);
    },
  );
});

describe('S6-On: every rule of Lab that names the tests chosen (K2)', () => {
  /** What each rule shows, read by hand from the file: for a list `chosen`, never empty. */
  const has =
    (...tests: string[]) =>
    (chosen: string[]) =>
      tests.some((t) => chosen.includes(t));
  const SHOWN_WHEN: Record<string, (chosen: string[]) => boolean> = {
    // `arrayContains([HPV, PCR], order1)`: EVERY chosen test is one of the two (step B3).
    hpventrypoint: (chosen) => chosen.every((t) => t === HPV || t === PCR),
    hivstatus: has(HPV),
    screentype: has(HPV),
    collecttype: has(HPV),
    collectdate: has(HPV),
    cd4just: has(CD4),
    vljust: has(VIRAL_LOAD),
    pcrReason: has(PCR),
    motherStatus: has(PCR),
    expoChild: has(PCR),
    infantproph: has(PCR),
    infFeed: has(PCR),
    moPmtctReg: has(PCR),
  };
  const looked = (chosen: string[]): void => {
    const { state } = fill(labModel(), [{ ...LAB_ENC, order1: chosen }]);
    const where = JSON.stringify(chosen);
    const shown = shownIds(state).filter((id) => id in SHOWN_WHEN);
    const expected = Object.keys(SHOWN_WHEN).filter(
      (id) => chosen.length > 0 && SHOWN_WHEN[id]?.(chosen),
    );
    expect(shown.sort(), where).toEqual(expected.sort());
    // Each of them asks for its answer, by its own rule on `order1`.
    const refused = state.questions.filter((x) => x.id in SHOWN_WHEN && x.refused.length > 0);
    expect(refused.map((x) => x.id).sort(), where).toEqual(expected.sort());
    expect(
      state.rules.filter((r) => r.outcome === 'cannotBeSaid'),
      where,
    ).toEqual([]);
  };

  test('s6-On-each: over no test and over each test', marks('s6-On-each'), () => {
    looked([]);
    for (const one of TESTS) looked([one]);
  });

  test(
    's6-On-pairs: over pairs, in both orders for the tests the rules name',
    marks('s6-On-pairs'),
    () => {
      const named = [HPV, PCR, VIRAL_LOAD, CD4];
      for (const a of named) for (const b of TESTS) if (a !== b) looked([a, b]);
      for (const a of named) for (const b of TESTS) if (a !== b) looked([b, a]);
      // Pairs of tests no rule names: all alike, so a row of them stands for the rest.
      const others = TESTS.filter((t) => !named.includes(t));
      for (const [i, a] of others.entries()) looked([a, others[(i + 1) % others.length] ?? a]);
    },
  );
});

describe('a new form', () => {
  test(
    's6-Oc-plan: two orders, by the form’s provider, with no observation, group, path or date',
    marks('s6-Oc-plan'),
    () => {
      const plan = planned6(labFilled());
      expect(plan.orders).toEqual([order(VIRAL_LOAD), order(CREATININE)]);
      expect([...(plan.orderTests ?? [])].sort()).toEqual([...TESTS].sort());
      expect(plan.observations.map((o) => o.question)).toEqual(['vljust', 'followupCategory']);
      const other = planned6(
        fill(labModel(), [{ ...TWO_TESTS, provider: OTHER_PROVIDER }, WITH_VL]),
      );
      expect(other.orders?.map((o) => o.orderer)).toEqual([OTHER_PROVIDER, OTHER_PROVIDER]);
    },
  );

  test(
    's6-Od-plan: a visit dated 10 days ago: the plan has its date, the orders none',
    marks('s6-Od-plan'),
    () => {
      const late = planned6(fill(labModel(), [{ ...TWO_TESTS, encDate: '2026-12-12' }, WITH_VL]));
      expect(late.date.sent.slice(0, 10)).toBe('2026-12-12');
      expect(late.orders).toEqual([order(VIRAL_LOAD), order(CREATININE)]);
    },
  );

  test(
    's6-3-none: no test chosen: no orders in the plan, but the tests the form lists',
    marks('s6-3-none'),
    () => {
      const plan = planned6(fill(labModel(), [{ ...LAB_ENC, assNote: 'Synthetic note' }]));
      expect('orders' in plan).toBe(false);
      expect(plan.orderTests).toHaveLength(39);
    },
  );
});

describe('what is held compared with what was planned', () => {
  const compared = (
    change: (held: Held6) => void,
    plan: Plan6 = planned6(labFilled()),
  ): string[] => {
    const held = held6(plan);
    change(held);
    return differencesOf(plan, held).map(inShort).sort();
  };

  test('s6-3-compare: the same; one too few; another test; twice', marks('s6-3-compare'), () => {
    expect(compared(() => undefined)).toEqual([]);
    expect(compared((held) => delete held.orders)).toEqual([
      'order:plannedNotHeld',
      'order:plannedNotHeld',
    ]);
    expect(compared((held) => held.orders?.pop())).toEqual(['order:plannedNotHeld']);
    expect(compared((held) => (heldOf(held, CREATININE).concept = CD4))).toEqual([
      'order:heldNotPlanned',
      'order:plannedNotHeld',
    ]);
    expect(
      compared((held) => held.orders?.push({ ...heldOf(held, CREATININE), uuid: 'twice' })),
    ).toEqual(['order:heldNotPlanned']);
  });

  test('s6-3-compare-who: another orderer, another care setting', marks('s6-3-compare-who'), () => {
    expect(compared((held) => (heldOf(held, CREATININE).orderer = OTHER_PROVIDER))).toEqual([
      'order:otherOrderer',
    ]);
    expect(compared((held) => (heldOf(held, CREATININE).careSetting = 'inpatient'))).toEqual([
      'order:otherCareSetting',
    ]);
  });

  test(
    's6-Oi-compare: an order of a test the form does not list is no difference; one it lists is',
    marks('s6-Oi-compare'),
    () => {
      const elsewhere = (concept: string) => (held: Held6) =>
        held.orders?.push({
          ...heldOrder({ concept, careSetting: CARE_SETTING, orderer: OTHER_PROVIDER }),
        });
      expect(compared(elsewhere('a test no question lists'))).toEqual([]);
      expect(compared(elsewhere(CD4))).toEqual(['order:heldNotPlanned']);
      const none = planned6(fill(labModel(), [{ ...LAB_ENC, assNote: 'Synthetic note' }]));
      expect(
        compared(
          (held) =>
            (held.orders = [
              heldOrder({ concept: CD4, careSetting: CARE_SETTING, orderer: PROVIDER }),
            ]),
          none,
        ),
      ).toEqual(['order:heldNotPlanned']);
    },
  );

  test(
    's6-Wc-orders: the look after no answer compares the orders: never a second one',
    marks('s6-Wc-orders'),
    () => {
      const plan = planned6(labFilled());
      const held = held6(plan);
      expect(engine.lookFor(plan, [held]).outcome).toBe('foundSame');
      held.orders?.pop();
      expect(engine.lookFor(plan, [held]).outcome).toBe('foundOther');
    },
  );
});

describe('an edit', () => {
  const saved = (): Held6 => held6(planned6(labFilled()));

  test('s6-Oe-plan: an answer changed: neither order is in the plan', marks('s6-Oe-plan'), () => {
    const held = saved();
    expect(engine.readAnswers(labModel(), held)['order1']).toEqual([VIRAL_LOAD, CREATININE]);
    const edit = labEdited(held, [{ assNote: 'Synthetic note' }]);
    expect('orders' in edit).toBe(false);
    expect(edit.add.map((o) => o.question)).toEqual(['assNote']);
  });

  test('s6-Oe-nothing: opened and saved with no change (step A6)', marks('s6-Oe-nothing'), () => {
    expect(labEdit(saved(), [])).toEqual({ nothingChanged: true });
  });

  test(
    's6-Of-plan: Creatinine removed and CD4 added: one struck out, one new, the viral load in no list',
    marks('s6-Of-plan'),
    () => {
      const held = saved();
      const cd4 = { cd4just: choice(labJson, 'cd4just', 'Baseline for new client') };
      const edit = labEdited(held, [{ order1: [VIRAL_LOAD, CD4] }, cd4]);
      expect(edit.orders).toEqual({
        void: [{ uuid: heldOf(held, CREATININE).uuid, concept: CREATININE }],
        add: [order(CD4)],
      });
      expect(edit.add.map((o) => o.question)).toEqual(['cd4just']);
    },
  );

  test(
    's6-Og-plan: one the laboratory has begun cannot be removed; the other can',
    marks('s6-Og-plan'),
    () => {
      const held = saved();
      heldOf(held, VIRAL_LOAD).begun = true;
      const stops = stopsOf(labEdit(held, [{ order1: [CREATININE] }]));
      expect(stops.map((s) => [s.kind, s.question])).toEqual([['orderBegun', 'order1']]);
      // The test's name is the form's or the server's: section 20 does not say which.
      expect(stops[0]?.message).toMatch(
        /^(Viral load|Test a8982474) has been begun by the laboratory and cannot be removed here\. Speak to the laboratory\.$/,
      );
      const edit = labEdited(held, [{ order1: [VIRAL_LOAD] }]);
      expect(edit.orders?.void.map((o) => o.concept)).toEqual([CREATININE]);
      expect(edit.orders?.add).toEqual([]);
    },
  );

  test(
    's6-Oh-plan: planned again from a second look that finds it begun: stopped',
    marks('s6-Oh-plan'),
    () => {
      const held = saved();
      const removed = [{ order1: [CREATININE] }];
      expect(labEdited(held, removed).orders?.void.map((o) => o.concept)).toEqual([VIRAL_LOAD]);
      const again = structuredClone(held);
      heldOf(again, VIRAL_LOAD).begun = true;
      expect(stopsOf(labEdit(again, removed)).map((s) => s.kind)).toEqual(['orderBegun']);
    },
  );

  test(
    's6-Oi-plan: an order placed elsewhere, for a test no question lists: in no question and no list',
    marks('s6-Oi-plan'),
    () => {
      const held = saved();
      held.orders?.push({
        ...heldOrder({ concept: 'not-on-the-form', careSetting: CARE_SETTING, orderer: PROVIDER }),
        uuid: 'elsewhere',
      });
      expect(engine.readAnswers(labModel(), held)['order1']).toEqual([VIRAL_LOAD, CREATININE]);
      for (const set of [{ order1: null }, { order1: [CD4] }, { assNote: 'Synthetic note' }]) {
        const text = JSON.stringify(labEdit(held, [set]));
        expect(text).not.toContain('elsewhere');
        expect(text).not.toContain('not-on-the-form');
      }
    },
  );

  test(
    's6-3-stopped: a held order that was stopped is not among the answers',
    marks('s6-3-stopped'),
    () => {
      const held = saved();
      heldOf(held, CREATININE).stopped = true;
      expect(engine.readAnswers(labModel(), held)['order1']).toEqual([VIRAL_LOAD]);
    },
  );

  test(
    's6-Oj-plan: the provider changed with a test added: kept orders stay; the new one has the new provider',
    marks('s6-Oj-plan'),
    () => {
      const cd4 = { cd4just: choice(labJson, 'cd4just', 'Baseline for new client') };
      const edit = labEdited(saved(), [
        { provider: OTHER_PROVIDER, order1: [VIRAL_LOAD, CREATININE, CD4] },
        cd4,
      ]);
      expect(edit.orders).toEqual({ void: [], add: [order(CD4, OTHER_PROVIDER)] });
      const alone = labEdited(saved(), [{ provider: OTHER_PROVIDER }]);
      expect('orders' in alone).toBe(false);
    },
  );

  test('s6-Ok-plan: the date changed: the orders are in no list', marks('s6-Ok-plan'), () => {
    const edit = labEdited(saved(), [{ encDate: '2026-12-20' }]);
    expect('orders' in edit).toBe(false);
    expect((edit.encounter?.['date'] as { sent?: string } | undefined)?.sent).toMatch(/2026-12-20/);
  });

  test(
    's6-Ol: the question hidden by its rule: not begun, struck out; begun, stopped',
    marks('s6-Ol'),
    () => {
      const model = openForm(
        'Lab, its tests hidden when a note is there',
        changed(labJson, (f) => {
          (rawIn(f, 'order1') as Json)['hide'] = { hideWhenExpression: '!isEmpty(assNote)' };
        }),
      );
      const held = held6(planned6(fill(model, [{ ...LAB_ENC, order1: [CREATININE] }])));
      const hide = [{ assNote: 'Synthetic note' }];
      expect(labEdited(held, hide, model).orders).toEqual({
        void: [{ uuid: heldOf(held, CREATININE).uuid, concept: CREATININE }],
        add: [],
      });
      heldOf(held, CREATININE).begun = true;
      const stops = stopsOf(labEdit(held, hide, model));
      expect(stops.map((s) => [s.kind, s.question])).toEqual([['orderBegun', 'order1']]);
    },
  );
});

// ---- Part 5's two cases, by its counts (questions, without the two groups).

const count = (w: Work): number =>
  w.state.questions.filter((x) => x.shown && !GROUPS.includes(x.id)).length;
const messagesOf = (w: Work, id: string): string[] =>
  w.state.questions.filter((x) => x.id === id).flatMap((x) => x.refused.map((r) => r.message));
const by = (id: string, label: string): Answers => ({ [id]: choice(labJson, id, label) });

describe('part 5: the third form’s two cases', () => {
  test('s6-case-A0: Lab opens with 6 questions', marks('s6-case-A0'), () => {
    const w = fill(labModel(), [LAB_ENC], WOMAN_A);
    expect(count(w)).toBe(6);
    expect(shownIds(w.state)).toEqual(expect.arrayContaining(['order1', 'otherOrder', 'assNote']));
  });

  test(
    's6-case-A: a woman of 34: viral load and creatinine, then CD4 in an edit',
    marks('s6-case-A'),
    () => {
      const at = (...sets: Answers[]): Work => fill(labModel(), [LAB_ENC, ...sets], WOMAN_A);
      const one = at({ order1: [VIRAL_LOAD] });
      expect(count(one)).toBe(7);
      const two = at({ order1: [VIRAL_LOAD, CREATININE] });
      expect(count(two)).toBe(7);
      expect(messagesOf(two, 'vljust')).toEqual(['Viral load required.']);
      expect(stopsOf(planOf(two)).map((s) => s.question)).toEqual(['vljust']);
      const filled = at(
        { order1: [VIRAL_LOAD, CREATININE] },
        by('vljust', 'Follow up VL'),
        by('followupCategory', 'Routine VL'),
      );
      expect(count(filled)).toBe(8);
      const plan = planned6(filled);
      expect([plan.orders?.length, plan.observations.map((o) => o.kind)]).toEqual([
        2,
        ['coded', 'coded'],
      ]);
      const held = held6(plan);
      expect(labEdit(held, [])).toEqual({ nothingChanged: true });
      const swapped = editOf(labModel(), held, [{ order1: [VIRAL_LOAD, CD4] }], { enc: LAB_ENC });
      expect(count(swapped.work)).toBe(9);
      expect(messagesOf(swapped.work, 'cd4just')).toEqual(['Justification required required.']);
      const last = labEdited(held, [
        { order1: [VIRAL_LOAD, CD4] },
        by('cd4just', 'Baseline for new client'),
      ]);
      expect([last.orders?.void.length, last.orders?.add.length, last.add.length]).toEqual([
        1, 1, 1,
      ]);
    },
  );

  test(
    's6-case-B: a woman of 41: HPV, the entry point that goes and comes back',
    marks('s6-case-B'),
    () => {
      const sets: Answers[] = [LAB_ENC];
      const step = (set: Answers): Work => {
        sets.push(set);
        return fill(labModel(), sets, WOMAN_B);
      };
      expect(count(step({ order1: [HPV] }))).toBe(11);
      step(by('hpventrypoint', 'Other'));
      expect(count(step({ hpvorder: 'Outreach camp' }))).toBe(12);
      const both = step({ order1: [HPV, VIRAL_LOAD] });
      expect(count(both)).toBe(11);
      expect(shownIds(both.state)).not.toEqual(expect.arrayContaining(['hpventrypoint']));
      const back = step({ order1: [HPV] });
      expect(count(back)).toBe(11);
      expect(messagesOf(back, 'hpventrypoint')).toEqual(['Entry Point is required.']);
      step(by('hpventrypoint', 'Other'));
      step({
        hpvorder: 'Outreach camp',
        ...by('hivstatus', 'Non-Reactive'),
        ...by('screentype', 'Initial screening'),
        ...by('collecttype', 'Self collected'),
      });
      const early = step({ collectdate: '2026-12-23' });
      expect(messagesOf(early, 'collectdate')).toEqual([
        'Date should be before the encounter date.',
      ]);
      const done = step({
        collectdate: '2026-12-22',
        otherOrder: 'Vitamin B12',
        assNote: 'Sample handed in at reception',
      });
      const plan = planned6(done);
      expect(plan.orders?.map((o) => o.concept)).toEqual([HPV]);
      const groups = plan.observations.filter((o) => o.kind === 'group');
      expect(groups.map((g) => g.question).sort()).toEqual([...GROUPS].sort());
      const inside = groups.flatMap((g) => g.members ?? []);
      expect([inside.length, plan.observations.length - groups.length + inside.length]).toEqual([
        3, 8,
      ]);
      // B7: the laboratory has begun it; the note changed.
      const held = held6(plan);
      heldOf(held, HPV).begun = true;
      const edit = edited(
        editOf(labModel(), held, [{ assNote: 'Sample sent on' }], {
          enc: LAB_ENC,
          patient: WOMAN_B,
        }),
      );
      expect('orders' in edit).toBe(false);
      expect([edit.replace.length, edit.add.length, edit.void.length]).toEqual([1, 0, 0]);
    },
  );
});
