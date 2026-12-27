// A date with a time (docs/forms/nested-groups-finding.md, at the top of the repository, section 7):
// first the hold, then the build. Written from that page and from the names the core exports; the
// engine's code was not read. Everyone and every answer is made up.
//
// The hold's checks hold after the build too: the form does not open and the reason names the
// question, or it opens and the time is kept. Which clock the time is sent by is not decided (the
// page asks for one architect's line, by `s9-Fc-zones`): a planned time passes here as it was given,
// or as the same instant.
import { describe, expect, test } from 'vitest';
import { marks, numberQuestion, read, type FormModel } from '../support/forms.js';
import { ENC, held6, stopsOf, type Answers, type EditResult6, type Work } from '../support/s6.js';
import {
  differences7,
  edit7,
  fill7,
  openedAgain,
  plan7,
  question,
  seven,
  type Json,
} from '../support/s7.js';
import { isNamed } from '../support/nested.js';
import { isWhole, notHeldForTime } from '../support/sweep.js';

/** AMPATH's "PREMEDICATION ADMINISTRATION TIME": its concept holds a date and time. */
const HOLDS_BOTH = 'bb3724c9-fbcc-49c5-9702-6cde0be325ca';
const asked = (rendering: string): Json => ({
  label: 'Made-up moment',
  type: 'obs',
  id: 'moment',
  questionOptions: { rendering, concept: HOLDS_BOTH },
});
const TIMED = seven([asked('datetime'), numberQuestion('beside')]);
const HOW = { facts: { conceptDatatypes: { [HOLDS_BOTH]: 'Datetime' } } };
const EARLY = '2026-12-21T08:20';
const LATE = '2026-12-21T10:35';

function modelOf(form: Json): FormModel {
  const { model } = read(form);
  if (!model) throw new Error('the reader gives no model');
  return model;
}
const filled = (model: FormModel, given: Answers): Work => fill7(model, [ENC, given], HOW);
/** What a plan holds for the question, by the server's word that its concept holds both, and without. */
function plannedMoment(w: Work): unknown[] {
  const plan = plan7(w);
  if (!plan.planned) throw new Error(JSON.stringify(plan.stops));
  return plan.plan.observations.filter((o) => o.question === 'moment').map((o) => o.value);
}
const whole = (model: FormModel, planned: unknown[], given = LATE): boolean =>
  isWhole(question(model, 'moment'), given, planned);

describe('the hold: a date with a time', () => {
  test(
    'time-hold: a made-up form that asks one does not open, and the reason names the question; or it opens and the time is planned',
    marks('time-hold'),
    () => {
      const r = read(TIMED);
      if (r.report.held.length > 0) expect(notHeldForTime(r)).toBeNull();
      else {
        const model = modelOf(TIMED);
        const planned = plannedMoment(filled(model, { moment: LATE }));
        expect(whole(model, planned), JSON.stringify(planned)).toBe(true);
      }
    },
  );
  test(
    'time-plan-never-silent: held or not, a plan that is made has the time; else a stop names the question',
    marks('time-plan-never-silent'),
    () => {
      const model = modelOf(TIMED);
      const facts = [HOW, {}];
      for (const how of facts) {
        const w = fill7(model, [ENC, { moment: LATE }], how);
        expect(w.answers['moment']).toBe(LATE);
        const plan = plan7(w);
        if (!plan.planned) expect(isNamed(model, plan.stops, 'moment')).toBe(true);
        else expect(plannedMoment(w).map((v) => whole(model, [v]))).toEqual([true]);
      }
    },
  );
  test(
    'time-edit-never-silent: a saved form opened to edit, and the time alone changed: the new time is in the edit, or a stop names the question',
    marks('time-edit-never-silent'),
    () => {
      const model = modelOf(TIMED);
      // Saved with its day, in the way the engine saves a day today: the plan of a day alone.
      const day = plan7(filled(modelOf(seven([asked('date')])), { moment: '2026-12-21' }));
      if (!day.planned) throw new Error(JSON.stringify(day.stops));
      const { work, result } = edit7(model, held6(day.plan), [{ moment: LATE }], HOW);
      expect(work.answers['moment']).toBe(LATE);
      if ('planned' in result && !result.planned)
        expect(isNamed(model, stopsOf(result), 'moment')).toBe(true);
      else expect(newTimes(model, result)).toEqual([LATE]);
    },
  );
  test(
    'time-hold-no-other: a day alone on a concept that holds a date and time opens, and is sent as that day, as it is decided',
    marks('time-hold-no-other'),
    () => {
      const form = seven([asked('date'), numberQuestion('beside')]);
      expect(read(form).report.held).toEqual([]);
      const model = modelOf(form);
      const planned = plannedMoment(filled(model, { moment: '2026-12-21', beside: 20 }));
      expect(whole(model, planned, '2026-12-21'), JSON.stringify(planned)).toBe(true);
    },
  );
});
/** The times an edit carries that are one of the two given: as given, or as the same instant. */
function newTimes(model: FormModel, result: EditResult6): string[] {
  const found: string[] = [];
  const look = (x: unknown): void => {
    if (typeof x === 'string') {
      for (const time of [EARLY, LATE]) if (whole(model, [x], time)) found.push(time);
    } else if (x && typeof x === 'object') Object.values(x).forEach(look);
  };
  if ('planned' in result && result.planned) look([result.edit.add, result.edit.replace]);
  return [...new Set(found)];
}

describe('the build: a date with a time is kept', () => {
  test(
    'time-kept: entered with a time, sent with it, read back with it; another time held is a difference; and an edit that changes only the time carries the new one',
    marks('time-kept'),
    () => {
      expect(read(TIMED).report.held, 'the form does not open').toEqual([]);
      const model = modelOf(TIMED);
      const early = plan7(filled(model, { moment: EARLY }));
      const late = plan7(filled(model, { moment: LATE }));
      if (!early.planned || !late.planned) throw new Error('Save is held');
      expect(whole(model, plannedMoment(filled(model, { moment: EARLY })), EARLY)).toBe(true);
      const held = held6(early.plan);
      expect(String(openedAgain(model, held)['moment']).startsWith(EARLY)).toBe(true);
      expect(differences7(early.plan, held)).toEqual([]);
      expect(differences7(late.plan, held).map((d) => d.kind)).toEqual(['otherValue']);
      expect(edit7(model, held, [], HOW).result).toEqual({ nothingChanged: true });
      expect(newTimes(model, edit7(model, held, [{ moment: LATE }], HOW).result)).toEqual([LATE]);
    },
  );
  test(
    'time-malformed: a moment that is none is refused by the state, at the question',
    marks('time-malformed'),
    () => {
      expect(read(TIMED).report.held, 'the form does not open').toEqual([]);
      for (const none of ['2026-12-21T25:00', '2026-12-21T10:75', '2026-13-01T10:00', 'T10:00']) {
        const w = filled(modelOf(TIMED), { moment: none });
        const at = w.state.questions.find((x) => x.address === 'moment');
        expect(at?.refused.length, none).toBeGreaterThan(0);
      }
    },
  );
});
