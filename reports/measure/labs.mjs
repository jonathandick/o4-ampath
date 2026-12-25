// Sitting E2 of docs/design/extraction.md, part 5: laboratory answers and orders for the invented
// patients, which sitting E1 had not. MADE-UP DATA ONLY. Through the test backend's own ordinary
// interface, so that the backend itself says what such a record looks like:
//
//   node reports/measure/labs.mjs        after reports/1a.sh; before reports/measure/e1.sh seed
//
// For each of the fourteen: one order for a viral load on the last visit record, and, five days after
// that visit, two results filed with the person and with no visit record (as results come back from a
// laboratory): a viral load and a CD4 percentage. The test backend holds no question for the CD4
// count (AMPATH's 5497), so the generator writes its counts in rows of the percentage's shape. The
// values are invented and mean nothing; the generator makes its own days and values. A patient who
// has any order already is passed over.
import { readFileSync } from "node:fs";

const base = process.env.OPENMRS_URL ?? "http://localhost:8080/openmrs";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw new Error("the test backend on this computer only");
const VIRAL_LOAD = "a8982474-1350-11df-a1f1-0026b9348838"; // AMPATH's number 856
const CD4 = "a8970a26-1350-11df-a1f1-0026b9348838"; // the percentage, 730
const call = async (method, path, body) => {
  const res = await fetch(`${base}/ws/rest/v1${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from("admin:Admin123").toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok)
    throw new Error(`${method} ${path}: ${res.status} ${text.slice(0, 600)}`);
  return JSON.parse(text);
};

const { patients } = JSON.parse(
  readFileSync(new URL("../step-1a/records.json", import.meta.url), "utf8"),
);
const provider = (await call("GET", "/provider?limit=1")).results[0].uuid;
const settings = (await call("GET", "/caresetting")).results;
const outpatient = settings.find((s) => /out/i.test(s.display)).uuid;
let n = 0;
for (const { uuid } of patients) {
  const visits = (
    await call(
      "GET",
      `/encounter?patient=${uuid}&v=custom:(uuid,encounterDatetime)&limit=100`,
    )
  ).results.sort((a, b) =>
    a.encounterDatetime < b.encounterDatetime ? -1 : 1,
  );
  const last = visits.at(-1);
  const held = await call("GET", `/obs?patient=${uuid}&concept=${CD4}`);
  if (held.results.length) continue;
  if (!(await call("GET", `/order?patient=${uuid}`)).results.length)
    await call("POST", "/order", {
      type: "testorder",
      patient: uuid,
      concept: VIRAL_LOAD,
      encounter: last.uuid,
      orderer: provider,
      careSetting: outpatient,
      dateActivated: last.encounterDatetime,
    });
  const day = new Date(Date.parse(last.encounterDatetime) + 5 * 86_400_000)
    .toISOString()
    .replace("Z", "+0000");
  for (const [concept, value] of [
    [VIRAL_LOAD, 40 + 100 * n],
    [CD4, 10 + 2 * n],
  ])
    await call("POST", "/obs", {
      person: uuid,
      concept,
      obsDatetime: day,
      value,
    });
  n++;
}
console.log(
  `E2: an order and two laboratory answers for each of ${n} invented patients`,
);
