#!/usr/bin/env node
// Looks for records damaged by a date or place changed in one request that also named a member of a
// group (docs/forms/date-rejudges-trial.md, "Found beside the brief"). IT ONLY READS: every call it
// makes is a GET. It mends nothing. What it found, and what it cannot see:
// docs/forms/damaged-records-look.md.
//
//   node scripts/find-doubled-readings.mjs               every patient the search lists
//   node scripts/find-doubled-readings.mjs <id> [...]    these patients, by their ids
//   node scripts/find-doubled-readings.mjs -             the same, the ids read from the input
//
// For the Docker test backend and its made-up patients; never a real server. OPENMRS_URL (default
// http://localhost:8080/openmrs), OPENMRS_USER and OPENMRS_PASSWORD (default: the backend's
// well-known test login). It prints ids and concepts' names; no patient's name and no value.
//
// For each patient, every observation of GET /obs?patient= is read, and two things are told:
//   under a struck group   a live observation whose group is voided: the reading was made anew in
//                          the group that took its place, or it stands alone; either way a chart
//                          that reads observations still counts this one
//   twice in one group     a live group holding more live members of one concept than the form's
//                          file has questions for. Where the form's file is not known, two members
//                          of one concept at the same place in the form are told apart, "to look at"
//
// A patient who was removed has every observation struck, the leftovers too, so nothing can be seen of
// what was wrong with the record: such a patient is counted apart, and is not a clean one.
//
// Exit code 0: looked, nothing found. 2: looked, something found. 1: it could not look.
import console from "node:console";
import process from "node:process";
import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { URL } from "node:url";

const { fetch, AbortSignal } = globalThis;
const base = `${process.env.OPENMRS_URL ?? "http://localhost:8080/openmrs"}/ws/rest/v1`;
const login = `${process.env.OPENMRS_USER ?? "admin"}:${process.env.OPENMRS_PASSWORD ?? "Admin123"}`;
const headers = {
  Authorization: `Basic ${Buffer.from(login).toString("base64")}`,
};
const PAGE = 100;

async function get(path) {
  const res = await fetch(`${base}${path}`, {
    headers,
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`GET ${path} answered ${res.status}`);
  return res.json();
}
/** Every row of a list, a page at a time, until the server names no next page. */
async function every(path) {
  const rows = [];
  for (;;) {
    const page = await get(`${path}&limit=${PAGE}&startIndex=${rows.length}`);
    rows.push(...page.results);
    if (page.results.length === 0 || !page.links?.some((l) => l.rel === "next"))
      return rows;
  }
}

// ---- The forms' files: for a form record, how many live members of each concept a group may hold.

const at = (path) => new URL(`../${path}`, import.meta.url);
const json = (path) => JSON.parse(readFileSync(at(path), "utf8"));
/** Kinds of question that save one observation for each tick, so many of one concept are right. */
const MANY = new Set([
  "checkbox",
  "multiCheckbox",
  "checkbox-searchable",
  "repeating",
]);
const CHECKS_FORMS = "engine/sites/forms-checks/o4-form/forms";
const fileOf = new Map([
  ...Object.entries(json("forms/forms.json").forms).map(([id, f]) => [
    id,
    `forms/files/${f.file}`,
  ]),
  ...Object.entries(json(`${CHECKS_FORMS}/forms.json`).forms).map(
    ([id, file]) => [id, `${CHECKS_FORMS}/${file}`],
  ),
]);

const known = new Map();
/** For a form record: each group's concept, with the most live members of each concept it may hold. */
function roomIn(form) {
  if (known.has(form)) return known.get(form);
  const file = fileOf.get(form);
  const groups = file ? new Map() : null;
  const visit = (question) => {
    const inside = question.questions ?? [];
    const concept = question.questionOptions?.concept;
    if (inside.length > 0 && concept) {
      const room = new Map();
      for (const one of inside) {
        const { concept: member, rendering } = one.questionOptions ?? {};
        if (member)
          room.set(
            member,
            (room.get(member) ?? 0) + (MANY.has(rendering) ? Infinity : 1),
          );
      }
      // Two groups of one concept: the wider of the two, so that nothing right is told as wrong.
      const wider = groups.get(concept) ?? new Map();
      for (const [member, n] of room)
        wider.set(member, Math.max(n, wider.get(member) ?? 0));
      groups.set(concept, wider);
    }
    inside.forEach(visit);
  };
  if (groups)
    for (const page of json(file).pages ?? [])
      for (const section of page.sections ?? [])
        (section.questions ?? []).forEach(visit);
  known.set(form, groups);
  return groups;
}

// ---- The look.

const OBS =
  "custom:(uuid,voided,formFieldPath,concept:(uuid,display)," +
  "obsGroup:(uuid,voided,concept:(uuid)),encounter:(uuid,voided,form:(uuid)))";

function look(patient, listed) {
  const found = [];
  const live = listed.filter((o) => !o.voided);
  const say = (kind, o, more) =>
    found.push({ kind, patient, encounter: o.encounter?.uuid ?? 'none', concept: o.concept.display, ...more }); // prettier-ignore
  for (const o of live)
    if (o.obsGroup?.voided) say('under a struck group', o, { observation: o.uuid, group: o.obsGroup.uuid }); // prettier-ignore

  const groups = new Map();
  for (const o of live)
    if (o.obsGroup && !o.obsGroup.voided) {
      const key = `${o.obsGroup.uuid} ${o.concept.uuid}`;
      groups.set(key, [...(groups.get(key) ?? []), o]);
    }
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const [first] = members;
    const more = {
      observation: members.map((o) => o.uuid).join(" "),
      group: first.obsGroup.uuid,
    };
    const room = roomIn(first.encounter?.form?.uuid)?.get(
      first.obsGroup.concept.uuid,
    );
    if (room) {
      if (members.length > (room.get(first.concept.uuid) ?? 1))
        say("twice in one group", first, more);
    } else {
      const places = members.map((o) => o.formFieldPath);
      if (new Set(places).size < places.length)
        say("to look at: no form file", first, more);
    }
  }
  return found;
}

const asked = process.argv.slice(2);
const wanted =
  asked[0] === "-"
    ? (await text(process.stdin)).split(/\s+/).filter(Boolean)
    : asked;
let read = 0;
let voided = 0;
let removed = 0;
const encounters = new Set();
const found = [];
try {
  // Every identifier the test backend gives begins with 100, so the search lists every live patient.
  const patients = wanted.length > 0 ? wanted : (await every('/patient?q=100&v=custom:(uuid)')).map((p) => p.uuid); // prettier-ignore
  const queue = [...patients];
  const worker = async () => {
    for (let patient = queue.shift(); patient; patient = queue.shift()) {
      const id = encodeURIComponent(patient);
      // An id the server does not know is an error, and not a patient with nothing wrong.
      if ((await get(`/patient/${id}?v=custom:(uuid,voided)`)).voided) {
        removed += 1;
        continue;
      }
      const listed = await every(`/obs?patient=${id}&v=${OBS}`);
      read += listed.length;
      voided += listed.filter((o) => o.voided).length;
      for (const o of listed) if (o.encounter) encounters.add(o.encounter.uuid);
      found.push(...look(patient, listed));
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  if (removed > 0)
    console.log(
      `${removed} of the patients were removed: nothing can be seen of them here.`,
    );
  console.log(`${patients.length} patients, ${encounters.size} encounters with observations, ${read} observations read (${voided} of them voided).`); // prettier-ignore
} catch (e) {
  console.error(`It could not look: ${e.message}`);
  process.exit(1);
}
const kinds = new Map();
for (const f of found) kinds.set(f.kind, (kinds.get(f.kind) ?? 0) + 1);
if (found.length === 0) console.log("Nothing found.");
for (const [kind, n] of kinds) console.log(`${kind}: ${n}`);
for (const f of found.sort((a, b) => a.encounter.localeCompare(b.encounter)))
  console.log(`  ${f.kind}: ${f.concept}; patient ${f.patient}; encounter ${f.encounter}; group ${f.group}; observation ${f.observation}`); // prettier-ignore
process.exit(found.length > 0 ? 2 : 0);
