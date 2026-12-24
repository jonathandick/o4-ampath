// The transfer-to-facility picker at the core (specs/o4-forms-s7-amendment.md, S7-Fc to S7-Fj, Q18;
// the design note, section 21, item 4). Written by session 7D from those two
// alone; the engine's code was not read. The two questions are general consultation v1.2's, word for
// word. That form writes the picker as `rendering: "encounterLocation"` on an `obs` question, not as
// the two renderings section 21 names; the form's own words are what is held here.
//
// What the server gives back for a place's id on this text concept is the place's whole record
// (trial 11), so the held value here is `{ uuid, display }`. The same rows against the Docker backend
// are in e2e/forms-backend/checks/s7-picker.check.ts.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import type { HeldObservation } from '../support/save.js';
import {
  COMMUNITY_UNIT,
  INPATIENT,
  OTHER_FACILITY,
  PHARMACY,
  PICKER_CONCEPT,
  at7,
  differences7,
  edit7,
  fill7,
  heldWithPlace,
  opened,
  openedAgain,
  pickerForm,
  planned7,
  seven,
  lifted,
  CONSULTATION,
  type Answers,
} from '../support/s7.js';
import { ENC, PLACE, edited, type Held6, type Plan6 } from '../support/s6.js';

const PICKER = 'transferToFacility';
const FILLED: Answers = { ...ENC, pulse: 80, referralTo: OTHER_FACILITY, [PICKER]: INPATIENT.uuid };
const model = (): ReturnType<typeof opened>['model'] => opened(pickerForm()).model;
const saved = (): { plan: Plan6; held: Held6 } => {
  const plan = planned7(fill7(model(), [FILLED]));
  return { plan, held: heldWithPlace(plan, INPATIENT) };
};
const placeIn = (held: Held6): HeldObservation => {
  const found = held.observations.find((o) => o.concept === PICKER_CONCEPT);
  if (!found) throw new Error('no place is held');
  return found;
};
const withValue = (held: Held6, value: unknown): Held6 => {
  placeIn(held).value = value as string;
  return held;
};

describe('the picker', () => {
  test(
    's7-F-opens: general consultation v1.2’s question opens, asked only when a facility is referred to',
    marks('s7-F-opens'),
    () => {
      const shown = (referralTo: string | null): boolean =>
        at7(fill7(model(), [{ ...ENC, referralTo }]), PICKER).shown;
      expect([shown(OTHER_FACILITY), shown(COMMUNITY_UNIT), shown(null)]).toEqual([
        true,
        false,
        false,
      ]);
    },
  );
  test(
    's7-Fc-plan: one observation on the picker’s concept, the place’s id as text; the encounter’s own location is another thing',
    marks('s7-Fc-plan'),
    () => {
      const { plan } = saved();
      const places = plan.observations.filter((o) => o.concept === PICKER_CONCEPT);
      expect(places).toMatchObject([{ question: PICKER, kind: 'text', value: INPATIENT.uuid }]);
      expect(plan.location).toBe(PLACE);
    },
  );
  test(
    's7-Fc-compare: held as the place’s record, or as its id, it is what was sent',
    marks('s7-Fc-compare'),
    () => {
      const { plan, held } = saved();
      expect(differences7(plan, held)).toEqual([]);
      expect(differences7(plan, withValue(held, INPATIENT.uuid))).toEqual([]);
    },
  );
  test(
    's7-Fd: held as another place, as its name, as other text, or not held: not what was sent',
    marks('s7-Fd'),
    () => {
      for (const value of [PHARMACY, PHARMACY.uuid, INPATIENT.display, 'Synthetic clinic']) {
        const { plan, held } = saved();
        expect(
          differences7(plan, withValue(held, value)).map((d) => d.kind),
          JSON.stringify(value),
        ).toEqual(['otherValue']);
      }
      const { plan, held } = saved();
      held.observations = held.observations.filter((o) => o.concept !== PICKER_CONCEPT);
      expect(differences7(plan, held).map((d) => d.kind)).toEqual(['plannedNotHeld']);
    },
  );
  test(
    's7-Fe: opened to edit, the answer is the place’s id, from the record or from plain text; the visit’s location is not touched by it',
    marks('s7-Fe'),
    () => {
      const { held } = saved();
      expect(openedAgain(model(), held)[PICKER]).toBe(INPATIENT.uuid);
      expect(held.location).toBe(PLACE);
      expect(openedAgain(model(), withValue(held, INPATIENT.uuid))[PICKER]).toBe(INPATIENT.uuid);
      const w = fill7(model(), [openedAgain(model(), saved().held)]);
      expect(at7(w, PICKER).notAPlace).not.toBe(true);
    },
  );
  test(
    's7-Ff: the pulse changed: the edit says nothing of the place; nothing changed is nothing',
    marks('s7-Ff'),
    () => {
      const { held } = saved();
      expect(edit7(model(), held, []).result).toEqual({ nothingChanged: true });
      const edit = edited(edit7(model(), held, [{ pulse: 90 }]));
      expect(edit.replace).toHaveLength(1);
      expect([edit.void, edit.add]).toEqual([[], []]);
      expect(JSON.stringify([edit.replace, edit.void, edit.add])).not.toContain(INPATIENT.uuid);
      expect(edit.encounter ?? {}).toEqual({});
    },
  );
  test(
    's7-Fg: another place chosen replaces the old; cleared, it is struck out',
    marks('s7-Fg'),
    () => {
      const { held } = saved();
      const { uuid } = placeIn(held);
      const changed = edited(edit7(model(), held, [{ [PICKER]: PHARMACY.uuid }]));
      expect(changed.replace).toHaveLength(1);
      expect(JSON.stringify(changed.replace)).toContain(uuid);
      expect(JSON.stringify(changed.replace)).toContain(PHARMACY.uuid);
      expect([changed.void, changed.add]).toEqual([[], []]);
      expect(changed.encounter ?? {}).toEqual({});
      const cleared = edited(edit7(model(), held, [{ [PICKER]: null }]));
      expect(JSON.stringify(cleared.void)).toContain(uuid);
      expect([cleared.void.length, cleared.replace, cleared.add]).toEqual([1, [], []]);
    },
  );
  const TYPED = 'Synthetic clinic, typed long ago';
  test(
    's7-Fh: text that is no place’s id is kept as the answer and marked; an edit elsewhere leaves it; a place chosen replaces it',
    marks('s7-Fh'),
    () => {
      const held = withValue(saved().held, TYPED);
      expect(openedAgain(model(), held)[PICKER]).toBe(TYPED);
      const opening = edit7(model(), held, []);
      expect(at7(opening.work, PICKER)).toMatchObject({
        value: TYPED,
        notAPlace: true,
        refused: [],
      });
      expect(opening.result).toEqual({ nothingChanged: true });
      const elsewhere = edited(edit7(model(), held, [{ pulse: 90 }]));
      expect(JSON.stringify([elsewhere.void, elsewhere.replace, elsewhere.add])).not.toContain(
        placeIn(held).uuid,
      );
      const chosen = edited(edit7(model(), held, [{ [PICKER]: PHARMACY.uuid }]));
      expect(chosen.replace).toHaveLength(1);
      expect(JSON.stringify(chosen.replace)).toContain(PHARMACY.uuid);
    },
  );
  test(
    's7-Fi: hidden after a place was chosen: not sent in a new form, struck out in an edit',
    marks('s7-Fi'),
    () => {
      const hidden = { referralTo: COMMUNITY_UNIT };
      const plan = planned7(fill7(model(), [FILLED, hidden]));
      expect(plan.observations.map((o) => o.question)).toEqual(['pulse', 'referralTo']);
      const { held } = saved();
      const edit = edited(edit7(model(), held, [hidden]));
      expect(edit.void).toHaveLength(1);
      expect(JSON.stringify(edit.void)).toContain(placeIn(held).uuid);
    },
  );
  test(
    's7-Fj: the encounter’s own location changed in an edit is the encounter’s; the place referred to stays what it was',
    marks('s7-Fj'),
    () => {
      const { held } = saved();
      const edit = edited(
        edit7(model(), held, [], { enc: { ...ENC, encLocation: PHARMACY.uuid } }),
      );
      // The server saves every answer again then (sprint 3, D3): none of them becomes the new location.
      expect(JSON.stringify([edit.void, edit.replace, edit.add])).not.toContain(PHARMACY.uuid);
      expect(JSON.stringify(edit.encounter)).toContain(PHARMACY.uuid);
    },
  );
  test(
    's7-F-others: the same question in the other three forms opens the same way',
    marks('s7-F-others'),
    () => {
      for (const file of [
        CONSULTATION,
        'poc clinical review notes v1.0.json',
        'poc physiotherapy clinic form v1.0.json',
        'poc physical wellness check form v1.0.json',
      ]) {
        const asked = { ...lifted(file, PICKER) };
        delete asked['hide'];
        const w = fill7(opened(seven([asked])).model, [{ ...ENC, [PICKER]: INPATIENT.uuid }]);
        expect(planned7(w).observations, file).toMatchObject([
          { concept: PICKER_CONCEPT, kind: 'text', value: INPATIENT.uuid },
        ]);
      }
    },
  );
});
