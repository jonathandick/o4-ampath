// Step 3b: the made-up patients of the pairs (people.ts) as records on the Docker test backend,
// beside those of the earlier steps, which are not touched. Every one is written directly through
// the backend's ordinary interface, not through a form: a pair is one fact apart, and a form would
// add its own. Made-up data only; only this computer's backend is asked (step-1a/backend.mjs).
//   node reports/step-3b/make-records.ts          after reports/1a.sh, which resets the backend
import { FACTS, kindOf, question, valueOf, type Made } from "./pairs.ts";
import { PEOPLE, fixedId, moved } from "./people.ts";

interface Reply {
  status: number;
  text: string;
}
interface Backend {
  ok: (method: string, path: string, body?: unknown) => Promise<unknown>;
  call: (method: string, path: string, body?: unknown) => Promise<Reply>;
}
interface Found {
  provider: { uuid: string };
  role: { uuid: string };
  source: string;
  idType: string;
}
const at = (file: string): string => new URL(file, import.meta.url).href;
const { ok, call } = (await import(at("../step-1a/backend.mjs"))) as Backend;
const { fixtures } = (await import(
  at("../../engine/harness/forms-fixtures.mjs")
)) as { fixtures: () => Promise<Found> };
const list = async (
  path: string,
): Promise<{ uuid: string; name: string; retired?: boolean }[]> =>
  (
    (await ok("GET", path)) as {
      results: { uuid: string; name: string; retired?: boolean }[];
    }
  ).results;
const there = async (path: string): Promise<boolean> =>
  (await call("GET", path)).status === 200;

const found = await fixtures();
const first = [...PEOPLE.keys()][0] ?? "";
if (await there(`/person/${first}`)) {
  console.error(
    "step 3b: STOPPED: the pairs are there already: run reports/1a.sh, which resets the backend, first",
  );
  process.exit(1);
}

// ---- What the backend lacks: concepts under AMPATH's identifiers, and kinds of visit.
const kinds = new Map(
  (await list("/conceptdatatype?v=custom:(uuid,name)&limit=100")).map((x) => [
    x.name,
    x.uuid,
  ]),
);
const misc = (await list("/conceptclass?v=custom:(uuid,name)&limit=100")).find(
  (x) => x.name === "Misc",
)?.uuid;
const DATATYPES: Readonly<Record<string, string>> = {
  "return date": "Date",
  "date of death": "Date",
  "days of medicine dispensed": "Numeric",
};
let added = 0;
const concept = async (id: string, name: string, kind: string) => {
  if (await there(`/concept/${id}?v=ref`)) return;
  const body = (called: string) => ({
    uuid: id,
    names: [
      {
        name: called,
        locale: "en",
        localePreferred: true,
        conceptNameType: "FULLY_SPECIFIED",
      },
    ],
    datatype: kinds.get(kind),
    conceptClass: misc,
  });
  const r = await call("POST", "/concept", body(name));
  if (r.status >= 300)
    await ok("POST", "/concept", body(`${name} (AMPATH test data)`));
  added += 1;
};
for (const a of FACTS.answers) await concept(a.concept, a.answer, "N/A");
for (const q of FACTS.questions)
  await concept(q.concept, q.dictionary_name, DATATYPES[q.fact] ?? "Coded");
for (const k of FACTS.kinds)
  if (!(await there(`/encountertype/${k.identifier}`)))
    await ok("POST", "/encountertype", {
      uuid: k.identifier,
      name: `${k.kind} (step 3b, test data)`,
      description: "Synthetic test data",
    });
const visitType = (await list("/visittype?v=custom:(uuid,name,retired)")).find(
  (t) => !t.retired && t.name === "Facility Visit",
);
const locations = await list("/location?v=custom:(uuid,name)&limit=100");
const placeOf = (name: string): string => {
  const wanted = FACTS.places.find((p) => p.place === name);
  const held = locations.find((l) => l.name === wanted?.on_the_test_backend);
  if (!held) throw new Error(`the backend has no place for "${name}"`);
  return held.uuid;
};

// ---- The patients.
async function make(uuid: string, p: Made, n: number): Promise<void> {
  const { identifier } = (await ok(
    "POST",
    `/idgen/identifiersource/${found.source}/identifier`,
    {},
  )) as { identifier: string };
  await ok("POST", "/person", {
    uuid,
    names: [
      {
        givenName: "Synthetic",
        familyName: `Pairline ${String(n)}`,
        preferred: true,
      },
    ],
    gender: p.sex,
    birthdate: moved(p.born),
    birthdateEstimated: false,
  });
  await ok("POST", "/patient", {
    person: uuid,
    identifiers: [
      {
        identifier,
        identifierType: found.idType,
        location: placeOf("clinic one"),
        preferred: true,
      },
    ],
  });
  for (const [i, r] of p.records.entries()) {
    const visit = fixedId(`${uuid} visit ${String(i + 1)}`);
    const start = `${moved(r.on)}T${r.at ?? "00:00"}:00.000+0000`;
    await ok("POST", "/visit", {
      uuid: visit,
      patient: uuid,
      visitType: visitType?.uuid,
      location: placeOf(r.place),
      startDatetime: start,
      stopDatetime: `${moved(r.on)}T17:00:00.000+0000`,
    });
    await ok("POST", "/encounter", {
      uuid: fixedId(`${uuid} record ${String(i + 1)}`),
      patient: uuid,
      visit,
      encounterType: kindOf(r.kind).identifier,
      location: placeOf(r.place),
      encounterDatetime: start,
      encounterProviders: [
        { provider: found.provider.uuid, encounterRole: found.role.uuid },
      ],
      obs: r.answers.map(([fact, value]) => {
        const held = valueOf(value);
        return {
          concept: question(fact).concept,
          value:
            typeof held === "string" && /^\d{4}-\d{2}-\d{2}$/.test(held)
              ? moved(held)
              : held,
        };
      }),
    });
  }
  // A death on the person's record. The backend wants a cause: "UNKNOWN", since no pair gives one.
  if (p.died !== undefined || p.dead)
    await ok("POST", `/person/${uuid}`, {
      dead: true,
      ...(p.died ? { deathDate: `${moved(p.died)}T00:00:00.000+0000` } : {}),
      causeOfDeath: "a899b50a-1350-11df-a1f1-0026b9348838",
    });
}
const queue = [...PEOPLE].map(([uuid, p], n) => ({ uuid, p, n: n + 1 }));
const total = queue.length;
const worker = async (): Promise<void> => {
  for (let next = queue.shift(); next; next = queue.shift())
    await make(next.uuid, next.p, next.n);
};
await Promise.all(Array.from({ length: 6 }, worker));
console.log(
  `step 3b: ${String(added)} concepts added; ${String(total)} made-up patients written directly, beside those of the earlier steps`,
);
