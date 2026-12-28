/// <reference types="vite/client" />
// The page the screen's checks draw O4's form in, with no backend and no O3
// (the design note, section 16, item 3: "Drawing it with no backend and no
// O3"). Written by session 4D from section 16 alone; the screen's code is not read.
//
// The check sets `window.__o4Setup` before the page loads (Playwright's addInitScript); the page
// hands FormPanel made-up calls that answer from it, and writes every call it receives, and every
// call of the slot's functions, to `window.__o4Log`. Every patient and id here is made up.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import '@carbon/styles/css/styles.min.css';
import * as forms from '@o4/forms';
import * as ui from '@o4/forms-ui';
import triageText from '../../../harness/forms/ampath/poc triage encounter form v1.2.json?raw';
import dictionaryFile from '../../../harness/forms-dictionary/ampath-dictionary.json';

import type { Setup } from '../support/types.js';
import { keepingCalls } from './keeping-server.js';

export const FORM_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01';
export const PROVIDER_ROLE = 'role-made-up-1';
export const SIGNED_IN_PROVIDER = { uuid: 'provider-made-up-1', display: 'nurse - Made Up Nurse' };
export const SIGNED_IN_LOCATION = { uuid: 'location-made-up-1', display: 'Made-up Clinic' };

const setup: Setup = window.__o4Setup ?? {};
window.__o4Log = [];
const log = (call: string, ...args: unknown[]): void => {
  window.__o4Log.push({ call, args: JSON.parse(JSON.stringify(args)) as unknown[] });
};

const waiting = new Map<string, (() => void)[]>();
const released = new Set<string>();
window.__o4Release = (name) => {
  released.add(name);
  for (const go of waiting.get(name) ?? []) go();
  waiting.delete(name);
};
async function gate(name: string): Promise<void> {
  if (!(setup.hold ?? []).includes(name) || released.has(name)) return;
  await new Promise<void>((resolve) => {
    waiting.set(name, [...(waiting.get(name) ?? []), resolve]);
  });
}
const refused = (name: string) => ({
  ok: false as const,
  reached: false,
  message: `made-up failure of ${name}`,
  nothingRecorded: true,
});
/** Sprint 9: a refusal by a server that was reached, with its status: 401 is "nobody is logged in". */
const turnedAway = (name: string, status: number) => ({
  ...refused(name),
  reached: true,
  status,
  nothingRecorded: false,
});
async function need<T>(name: string, args: unknown[], answer: () => T) {
  log(name, ...args);
  await gate(name);
  if ((setup.fail ?? []).includes(name)) return refused(name);
  const status = setup.status?.[name];
  if (status !== undefined) return turnedAway(name, status);
  return answer();
}

// The dictionary as the server would give it (section 16, item 4: `concepts`, by the server's id,
// each `source: 'server'`), answered from the AMPATH export the core's checks use.
interface ExportConcept {
  datatype?: string;
  answers?: string[];
  allowDecimal?: boolean;
  limits?: { lowAbsolute?: number; hiAbsolute?: number };
}
const exported = (dictionaryFile as { concepts: Record<string, ExportConcept> }).concepts;

let created: Record<string, unknown> | null = null;
let lost = false;
let counter = 0;
const madeUpId = (): string => `00000000-0000-4000-9000-${String(++counter).padStart(12, '0')}`;
interface PlannedObs {
  path: string;
  concept: string;
  kind: string;
  value: number | string | null;
  members?: PlannedObs[];
  /** Sprint 6: an answer's own date (section 20, item 5). */
  date?: string;
}
/** What the backend would hold for a plan, faithfully (as e2e/forms/support/save.ts's heldFrom). */
function heldFrom(plan: Record<string, unknown>, uuid: string) {
  const observations: Record<string, unknown>[] = [];
  // A group's members, and theirs: a group may be a member of a group (rows in rows).
  const hold = (o: PlannedObs, id: string, group: string | null): void => {
    const members = (o.members ?? []).map((m) => ({ m, id: madeUpId() }));
    observations.push({
      uuid: id,
      namespace: 'o4-forms',
      path: o.path,
      concept: o.concept,
      value: o.value,
      group,
      ...(o.kind === 'group' ? { members: members.map((x) => x.id) } : {}),
      ...(o.date === undefined || group !== null ? {} : { date: o.date }),
    });
    for (const { m, id: mid } of members) hold(m, mid, id);
  };
  for (const o of plan['observations'] as PlannedObs[]) hold(o, madeUpId(), null);
  sprint7(observations);
  if (setup.serverTimes) heldTimes(observations);
  sprint10(observations);
  const date = plan['date'] as { kind: string; sent: string };
  return {
    uuid,
    instant:
      setup.heldInstant ??
      (date.kind === 'instant'
        ? date.sent.replace(/Z$/, '+0000')
        : `${date.sent}T00:00:00.000+0000`),
    encounterType: plan['encounterType'],
    form: plan['form'],
    location: plan['location'],
    visit: (plan['visit'] as string | undefined) ?? null,
    patient: plan['patient'],
    providers: [{ provider: plan['provider'], role: plan['providerRole'] }],
    observations,
    ...sprint6(plan),
  };
}

// Sprint 6, 6E: section 20's kinds, held as planned. A plan with none of them gives none.
interface PlannedDiagnosis {
  path: string;
  concept: string;
  rank: number;
  certainty: string;
}
/** As this page's server holds it: the one a check spoils may be a diagnosis of nothing. */
interface HeldDiagnosis extends Omit<PlannedDiagnosis, 'concept'> {
  uuid: string;
  namespace: string;
  concept: string | null;
  display: string;
}
interface PlannedOrder {
  concept: string;
  careSetting: string;
  orderer: string;
}
const nameOf = (concept: string): string => setup.names?.[concept] ?? `Concept ${concept}`;
function sprint6(plan: Record<string, unknown>): Record<string, unknown> {
  let diagnoses = ((plan['diagnoses'] ?? []) as PlannedDiagnosis[]).map((d): HeldDiagnosis => ({
    uuid: madeUpId(),
    namespace: 'o4-forms',
    path: d.path,
    concept: d.concept,
    rank: d.rank,
    certainty: d.certainty,
    display: nameOf(d.concept),
  }));
  const [first] = diagnoses;
  if (first && setup.spoilDiagnosis === 'noConcept') first.concept = null;
  if (first && setup.spoilDiagnosis === 'otherRank') first.rank += 1;
  if (setup.spoilDiagnosis === 'missing') diagnoses = diagnoses.slice(1);
  const orders = ((plan['orders'] ?? []) as PlannedOrder[]).map((o, i) => ({
    uuid: madeUpId(),
    concept: o.concept,
    display: nameOf(o.concept),
    orderNumber: `ORD-${String(i + 1)}`,
    orderer: o.orderer,
    careSetting: o.careSetting,
    dateActivated: `${now}.000+0000`,
    begun: false,
    stopped: false,
  }));
  return { ...(diagnoses.length ? { diagnoses } : {}), ...(orders.length ? { orders } : {}) };
}

// Sprint 7, 7E: what section 21 adds. A place saved as its id on a text concept comes back as the
// place's own record (the amendment's trial 11); a concept searched for comes back with its name.
interface HeldRow {
  value?: unknown;
  display?: string;
}
function sprint7(observations: HeldRow[]): void {
  for (const o of observations) {
    const place = (setup.places ?? []).find((p) => p.uuid === o.value);
    if (place) {
      const held = setup.spoilPlace ?? place;
      o.value = typeof held === 'string' ? held : { ...held };
      if (typeof held !== 'string') o.display = held.display;
    }
    const all = [...(setup.concepts ?? []), ...(setup.alsoConcepts ?? [])];
    const concept = all.find((c) => c.uuid === o.value);
    if (concept) o.display = concept.display.split('|')[0] ?? '';
  }
}
/** Sprint 9: a time of day as the server gives it back, with a meaningless day before it (trial 7). */
function heldTimes(observations: HeldRow[]): void {
  for (const o of observations) {
    const time = typeof o.value === 'string' ? /^(\d\d:\d\d)(:\d\d)?$/.exec(o.value) : null;
    if (time) o.value = `1970-01-01T${time[1] ?? ''}:00.000+0000`;
  }
}
/** Sprint 10: a value kept by its concept's kind (the amendment's trials 9 and 10), or held otherwise. */
function sprint10(observations: (HeldRow & { concept?: unknown })[]): void {
  for (const o of observations) {
    const concept = String(o.concept);
    const kind = exported[concept.toLowerCase()]?.datatype;
    if (setup.keepsByKind && kind === 'Text' && typeof o.value === 'number')
      o.value = String(o.value);
    if (setup.keepsByKind && kind === 'Numeric' && typeof o.value === 'string')
      o.value = Number.parseFloat(o.value);
    if (setup.holds && concept in setup.holds) o.value = setup.holds[concept];
  }
}
/** Sprint 10: a listed answer, and whether the server says it is a medicine, where it does. */
const withKind = <T extends { concept: string }>(a: T): T =>
  setup.medicines && a.concept in setup.medicines
    ? { ...a, isMedicine: setup.medicines[a.concept] }
    : a;
const answersOf = (concept: string): { concept: string; label: string }[] =>
  setup.conceptAnswers?.[concept] ??
  (setup.medicines && concept in setup.medicines ? [{ concept, label: nameOf(concept) }] : []);
/** The classes' ids in OpenMRS, since section 21 does not say whether a class is asked for by id. */
const CLASS_IDS: Record<string, string> = {
  Drug: '8d490dfc-c2cc-11de-8d13-0010c6dffd0f',
  Diagnosis: '8d4918b0-c2cc-11de-8d13-0010c6dffd0f',
  Finding: '8d491a9a-c2cc-11de-8d13-0010c6dffd0f',
  Symptom: '8d492954-c2cc-11de-8d13-0010c6dffd0f',
  'Symptom/Finding': '8d492b2a-c2cc-11de-8d13-0010c6dffd0f',
};
/**
 * Sprint 8: what a list holds for the words, each by the name a nurse is shown. A made-up name in
 * another language is written after a bar, "Neck sprain|cou": found by it, listed by the name before.
 */
const foundIn = <T extends { display: string }>(list: T[], words: string): T[] =>
  list
    .filter((c) => c.display.toLowerCase().includes(words.trim().toLowerCase()))
    .map((c) => ({ ...c, display: c.display.split('|')[0] ?? '' }));
/**
 * Sprint 8, section 22a, ruling 3: the search in two parts, made as it is stated, from the old
 * function's own answer: `also` is what the old one found less what is in `first`; and it fails as
 * the old one does. `more` is handed on beside them, as the old function has it.
 */
function inParts<T extends { uuid: string }>(all: T[], others: { uuid: string }[] = []) {
  const alone = (c: T): boolean => others.some((o) => o.uuid === c.uuid);
  return {
    first: all.filter((c) => !alone(c)),
    also: setup.alsoFails ? ('failed' as const) : all.filter(alone),
  };
}
const begins = (name: string, words: string): boolean =>
  name.toLowerCase().startsWith(words.trim().toLowerCase());
const sprint7Calls = {
  visitOf: (...args: unknown[]) =>
    need('visitOf', args, () => ({
      ok: true as const,
      visit:
        setup.visit === undefined
          ? {
              uuid: setup.visitUuid ?? 'visit-made-up-1',
              type: {
                uuid: setup.visitTypeUuid ?? 'visit-type-made-up-1',
                display: 'Made-up visit type',
              },
            }
          : setup.visit,
    })),
  conceptAnswers: (concepts: string[]) =>
    need('conceptAnswers', [concepts], () => ({
      ok: true as const,
      answers: Object.fromEntries(concepts.map((c) => [c, answersOf(c).map(withKind)])),
    })),
  searchConcepts: (words: string, classes: string[]) =>
    need('searchConcepts', [words, classes], () => ({
      ok: true as const,
      results: foundIn([...(setup.concepts ?? []), ...(setup.alsoConcepts ?? [])], words).filter(
        (c) => classes.includes(c.class) || classes.includes(CLASS_IDS[c.class] ?? ''),
      ),
      more: false,
    })),
  searchLocations: (words: string) =>
    need('searchLocations', [words], () => ({
      ok: true as const,
      results: (setup.places ?? []).filter((p) => begins(p.display, words)),
      more: (setup.placesMore ?? []).includes(words.trim()),
    })),
};
let edited = false;
let detailSaves = 0;
const record = setup.details ?? {};
const sprint6Calls = {
  ...(setup.diagnoses
    ? {
        searchDiagnoses: async (words: string) => {
          log('searchDiagnoses', words);
          await gate(`searchDiagnoses:${words.trim()}`);
          if ((setup.fail ?? []).includes('searchDiagnoses')) return refused('searchDiagnoses');
          const found = foundIn(
            [...(setup.diagnoses ?? []), ...(setup.alsoDiagnoses ?? [])],
            words,
          );
          const more = (setup.diagnosesMore ?? []).includes(words.trim());
          return { ok: true as const, found, ...(more ? { more: true as const } : {}) };
        },
      }
    : {}),
  ...(setup.details
    ? {
        personDetails: async (patient: string, types: string[]) => {
          log('personDetails', patient, types);
          await gate('personDetails');
          if ((setup.fail ?? []).includes('personDetails')) return refused('personDetails');
          return {
            ok: true as const,
            details: types
              .filter((t) => record[t] && !(setup.detailsMissing ?? []).includes(t))
              .map((t) => ({ uuid: `detail-${t}`, attributeType: t, ...record[t] })),
            missing: types.filter((t) => (setup.detailsMissing ?? []).includes(t)),
          };
        },
        saveDetails: async (patient: string, set: { attributeType: string; value: string }[]) => {
          log('saveDetails', patient, set);
          await gate('saveDetails');
          if (++detailSaves <= (setup.saveDetailsFails ?? 0)) {
            return { ...refused('saveDetails'), reached: true };
          }
          for (const s of set) record[s.attributeType] = { value: s.value, display: s.value };
          Object.assign(record, setup.detailsHeldAs);
          return { ok: true as const };
        },
      }
    : {}),
};

const inPartsCalls = {
  searchConceptsInParts: async (words: string, classes: string[]) => {
    const old = await sprint7Calls.searchConcepts(words, classes);
    if (!old.ok) return old;
    return { ok: true as const, ...inParts(old.results, setup.alsoConcepts), more: old.more };
  },
  ...(sprint6Calls.searchDiagnoses
    ? {
        searchDiagnosesInParts: async (words: string) => {
          const old = await sprint6Calls.searchDiagnoses?.(words);
          if (!old?.ok) return old;
          const { found, ...rest } = old;
          return { ...rest, ...inParts(found, setup.alsoDiagnoses) };
        },
      }
    : {}),
};

/**
 * Sprint 8, section 22, item 6, "Prescribe drug": `openPanel(name, { patient, visit })`, answering
 * 'closed' or 'refused'. O3's panel takes the form's place (the amendment's trial 29): the form is
 * out of sight and has no focus while it is open, and is back before 'closed' is answered.
 */
const panelCalls = {
  openPanel: async (name: string, at: unknown): Promise<'closed' | 'refused'> => {
    log('openPanel', name, at);
    if (setup.panel === 'throws') throw new Error('made-up failure of openPanel');
    if (setup.panel === 'refused') return 'refused';
    const place = document.getElementById('root');
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (place) place.style.display = 'none';
    await gate('openPanel');
    if (place) place.style.display = '';
    return 'closed';
  },
};

/** Sprint 9 (section 22e, item 4): the note of the same visit, the visit ended, the chart's notice. */
const sprint9Calls = {
  ...(setup.note === undefined
    ? {}
    : {
        sameVisitNote: async (...args: unknown[]) => {
          if (setup.noteThrows) {
            log('sameVisitNote', ...args);
            throw new Error('made-up failure of sameVisitNote');
          }
          return need('sameVisitNote', args, () => ({
            ok: true as const,
            note: setup.note ?? null,
          }));
        },
      }),
  visitEnded: (...args: unknown[]) =>
    need('visitEnded', args, () => ({ ok: true as const, stopped: setup.visitStopped ?? null })),
  notify: (notice: unknown) => {
    log('notify', notice);
  },
};

const calls = {
  session: () =>
    need('session', [], () => ({
      ok: true as const,
      session: setup.session ?? {
        authenticated: true,
        provider: SIGNED_IN_PROVIDER,
        location: SIGNED_IN_LOCATION,
      },
    })),
  dictionary: (concepts: string[]) =>
    need('dictionary', [concepts.length], () => {
      log('dictionaryAsked', concepts);
      const out: Record<string, unknown> = {};
      for (const asked of concepts) {
        if ((setup.lacks ?? []).includes(asked)) continue;
        const id = asked.toLowerCase();
        const c = exported[asked] ?? exported[id];
        if (!c) continue;
        out[id] = {
          source: 'server',
          datatype: c.datatype,
          answers: c.answers,
          allowDecimal: c.allowDecimal,
          limits: c.limits,
        };
      }
      return { ok: true as const, concepts: out };
    }),
  // Named in section 16, item 3, and not built: handed, so that the screen may use them once built.
  lastTriage: (...args: unknown[]) =>
    need('lastTriage', args, () => ({ ok: true as const, encounter: setup.lastTriage ?? null })),
  ranges: (...args: unknown[]) =>
    need('ranges', args, () => ({ ok: true as const, ranges: setup.ranges ?? [] })),
  locations: () =>
    need('locations', [], () => ({
      ok: true as const,
      locations: [SIGNED_IN_LOCATION, { uuid: 'location-made-up-2', display: 'Made-up Ward' }],
    })),
  providers: () =>
    need('providers', [], () => ({
      ok: true as const,
      providers: [SIGNED_IN_PROVIDER, { uuid: 'provider-made-up-2', display: 'Made Up Clinician' }],
    })),
  findAt: (...args: unknown[]) =>
    need('findAt', args, () => ({
      ok: true as const,
      encounters: setup.loseCreate && created && heldAt(String(args[2])) ? [created] : [],
    })),
  editEncounter: (...args: unknown[]) =>
    need('editEncounter', args, () => {
      edited = true;
      return { ok: true as const };
    }),
  createEncounter: async (plan: Record<string, unknown>) => {
    log('createEncounter', plan);
    await gate('createEncounter');
    if (setup.refuseCreate)
      return {
        ...refused('createEncounter'),
        reached: true,
        ...(setup.refusalWords === undefined ? {} : { message: setup.refusalWords }),
      };
    if (setup.loseCreate === 'before' && !lost) {
      lost = true;
      return { ...refused('createEncounter'), nothingRecorded: false };
    }
    const uuid = madeUpId();
    created = heldFrom(plan, uuid);
    if (setup.loseCreate === 'after' && !lost) {
      lost = true;
      return { ...refused('createEncounter'), nothingRecorded: false };
    }
    return { ok: true as const, uuid };
  },
  readEncounter: async (uuid: string) => {
    log('readEncounter', uuid);
    await gate('readEncounter');
    if (setup.saved?.uuid === uuid) {
      const encounter = (edited ? setup.savedAfterEdit : undefined) ?? setup.saved;
      return { ok: true as const, encounter };
    }
    if (setup.readBackFails !== undefined)
      return { ...refused('readEncounter'), reached: true, message: setup.readBackFails };
    if (!created || created['uuid'] !== uuid) return refused('readEncounter');
    return { ok: true as const, encounter: created };
  },
  ...sprint6Calls,
  ...sprint7Calls,
  ...inPartsCalls,
  ...sprint9Calls,
  ...(setup.noOpenPanel ? {} : panelCalls),
  // A server that carries out the edits handed to it, for the checks of a refused edit.
  ...(setup.server ? keepingCalls({ ...setup, server: setup.server }, log) : {}),
};

/**
 * Whether a search at exactly this instant finds the encounter. A server with a `heldInstant` reads
 * a time written with no zone by its own clock; without one, the instant is not looked at.
 */
function heldAt(searched: string): boolean {
  const held = setup.heldInstant;
  if (held === undefined) return true;
  const at = (written: string): number =>
    Date.parse(written.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  const zoned = /(Z|[+-]\d{2}:?\d{2})$/.test(searched);
  return at(zoned ? searched : `${searched}${held.slice(-5)}`) === at(held);
}

const slot =
  (name: string) =>
  (...args: unknown[]) => {
    log(name, ...args);
  };
const handed = {
  formUuid: FORM_RECORD,
  patientUuid: 'patient-made-up-1',
  patient:
    setup.patient === undefined ? { gender: 'male', birthDate: '2021-10-21' } : setup.patient,
  encounterUuid: setup.encounterUuid ?? '',
  visitUuid: setup.visitUuid ?? 'visit-made-up-1',
  visitStartDatetime: setup.visitStartDatetime ?? '2026-12-21T07:00:00.000+0000',
  ...(setup.visitTypeUuid === undefined
    ? {}
    : {
        visitTypeUuid: setup.visitTypeUuid,
        visit: {
          uuid: setup.visitUuid ?? 'visit-made-up-1',
          startDatetime: setup.visitStartDatetime ?? '2026-12-21T07:00:00.000+0000',
          stopDatetime: setup.visitStopDatetime ?? null,
          visitType: { uuid: setup.visitTypeUuid, display: 'Made-up visit type' },
        },
      }),
  closeWorkspace: slot('closeWorkspace'),
  closeWorkspaceWithSavedChanges: slot('closeWorkspaceWithSavedChanges'),
  setHasUnsavedChanges: slot('setHasUnsavedChanges'),
  handlePostResponse: slot('handlePostResponse'),
};
const now = setup.now ?? '2026-12-21T09:00:00';

window.__o4 = {
  forms,
  ui,
  triageText,
  dictionary: dictionaryFile,
  setup,
  held: () => created,
};

const place = document.getElementById('root');
if (!place) throw new Error('no #root');
const root = createRoot(place);
let drawing = 0;
/** Draws the form of the text, afresh; sprint 9's checks of every form draw one after another. */
function draw(formText: string): void {
  root.render(
    createElement(ui.FormPanel, {
      key: `drawing-${String(drawing++)}`,
      handed,
      calls,
      forms: { providerRole: PROVIDER_ROLE, files: { [FORM_RECORD]: formText } },
      now: () => new Date(now),
      closeAfterMs: 0,
    } as unknown as Parameters<typeof ui.FormPanel>[0]),
  );
}
window.__o4Draw = draw;
draw(setup.formText ?? triageText);
