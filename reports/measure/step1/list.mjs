// Step 1 of "Revision after the measurements" (docs/design/extraction.md): a working list made two
// ways, side by side. The patients MORE THAN 30 days past their return date as of a stated day, from
// AMPATH's summary (built by AMPATH's unchanged programs) and from the walk's table o4.visit_state,
// where every row also names the recorded answer that decided it. An EXPERIMENT: nothing in the
// product reads it. MADE-UP DATA ONLY. It reads the database and changes nothing in it.
//
//   node reports/measure/step1/list.mjs [YYYY-MM-DD]     the two lists and their differences,
//                                                        2026-03-31 if no day is given
//   node reports/measure/step1/list.mjs --struck         the same as of the last day on which each
//                                                        lone struck-out visit is still the newest
//   node reports/measure/step1/list.mjs --record         the walk again for every patient straight
//                                                        from the copy of the record, beside the table
//   node reports/measure/step1/list.mjs --page           writes the first 50 rows as an HTML page
//
// A patient's row is that of their newest clinical visit on or before the day. The days past are the
// day less the return date in force at that visit. Nobody is taken off for a death, a transfer or
// anything else: step 1's list is the return date alone.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { readAll } from "../e3/fill.ts";
import { KINDS_BY_NUMBER, REGIMENS } from "../e3/database.ts";
import { walk } from "../e3/walk.ts";

const DAYS = 30;
const OUT = new URL("../.out/", import.meta.url);
const PAGE = new URL(
  "../../../docs/reports/steps/extraction-step-1/",
  import.meta.url,
);
const CHART = "http://localhost:8080/openmrs/spa/patient/";
mkdirSync(OUT, { recursive: true });

/** The rows a statement gives, each an array of cells; "NULL" is null. */
function ask(statement) {
  const text = execFileSync(
    "docker",
    [
      "exec",
      "-i",
      "-e",
      "MYSQL_PWD=made-up",
      "o4-measure-held-1",
      "mysql",
      "-uroot",
      "--batch",
      "--skip-column-names",
      "--default-character-set=utf8",
      "-e",
      statement,
    ],
    { encoding: "utf8", maxBuffer: 2 ** 30 },
  );
  return text
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => line.split("\t").map((c) => (c === "NULL" ? null : c)));
}

const theDay = (text) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error(`no day: ${text}`);
  return `'${text}'`;
};

/** Each patient's newest clinical row of a table on or before the day. */
const newest = (table, clinical, day) => `
  (select person_id, max(encounter_datetime) as at from ${table}
    where ${clinical} = 1 and encounter_datetime < ${day} + interval 1 day group by person_id) n
  join ${table} s on s.person_id = n.person_id and s.encounter_datetime = n.at and s.${clinical} = 1`;

const ampathStatement = (day) => `
  select s.person_id, s.encounter_id, date(s.encounter_datetime), date(s.rtc_date), datediff(${day}, s.rtc_date)
  from ${newest("etl.flat_hiv_summary_v15b", "is_clinical_encounter", day)}
  where datediff(${day}, s.rtc_date) > ${DAYS}
  order by datediff(${day}, s.rtc_date), s.person_id, s.encounter_id`;

const walkStatement = (day) => `
  select s.person_id, s.encounter_id, date(s.encounter_datetime), s.return_date, datediff(${day}, s.return_date),
    s.return_date_obs, date(o.value_datetime), o.encounter_id, date(e.encounter_datetime),
    if(s.death_date <= ${day}, s.death_date, null), m.made_key, p.uuid,
    o.voided = 0 and e.voided = 0 and o.concept_id = 5096 and o.person_id = s.person_id
      and date(o.value_datetime) = s.return_date
  from ${newest("o4.visit_state", "is_clinical", day)}
  join amrs.person p on p.person_id = s.person_id
  join amrs.o4_made_patients m on m.person_id = s.person_id
  left join amrs.obs o on o.obs_id = s.return_date_obs
  left join amrs.encounter e on e.encounter_id = o.encounter_id
  where datediff(${day}, s.return_date) > ${DAYS}
  order by datediff(${day}, s.return_date), s.person_id, s.encounter_id`;

/** Run five times; the median by the clock round the database's own client. */
function timed(statement) {
  const took = [];
  let rows = [];
  for (let n = 0; n < 5; n += 1) {
    const from = process.hrtime.bigint();
    rows = ask(statement);
    took.push(Number(process.hrtime.bigint() - from) / 1e9);
  }
  took.sort((a, b) => a - b);
  // Two clinical visits in one minute would give a patient two rows: the higher number is kept.
  const one = new Map(rows.map((r) => [r[0], r]));
  return { rows: [...one.values()], median: took[2], worst: took[4] };
}

/** Why the two differ for one patient: a fault of AMPATH's that has a name, or nothing known. */
function reason(person, theirs, mine) {
  if (theirs[3] === null) return "unexplained";
  // A struck-out return date of this patient's, nothing put in its place, its visit still standing.
  const struck = ask(`select o.obs_id, o.encounter_id from amrs.obs o
    join amrs.encounter e on e.encounter_id = o.encounter_id and e.voided = 0
    where o.person_id = ${Number(person)} and o.concept_id = 5096 and o.voided = 1
      and date(o.value_datetime) = ${theDay(theirs[3])}
      and not exists (select 1 from amrs.obs r where r.previous_version = o.obs_id)`);
  const standing = ask(`select 1 from amrs.obs o
    join amrs.encounter e on e.encounter_id = o.encounter_id and e.voided = 0
    where o.person_id = ${Number(person)} and o.encounter_id = ${Number(theirs[1])}
      and o.concept_id = 5096 and o.voided = 0 and date(o.value_datetime) = ${theDay(theirs[3])}`);
  if (struck.length && !standing.length && mine[3] !== theirs[3])
    return `the lone struck-out answer (AMPATH still shows answer ${struck[0][0]} of visit record ${struck[0][1]}, struck out)`;
  return "unexplained";
}

/** The two lists as of a day, and every patient in which they differ. */
function both(dayText) {
  const day = theDay(dayText);
  const ampath = timed(ampathStatement(day));
  const ours = timed(walkStatement(day));
  const a = new Map(ampath.rows.map((r) => [r[0], r]));
  const w = new Map(ours.rows.map((r) => [r[0], r]));
  const differ = [];
  for (const person of new Set([...a.keys(), ...w.keys()])) {
    const x = a.get(person);
    const y = w.get(person);
    if (x && y && x[1] === y[1] && x[3] === y[3]) continue;
    // Each side's newest row for the patient, listed or not.
    const row = (table, clinical, column) =>
      ask(`select s.person_id, s.encounter_id, date(s.encounter_datetime), date(s.${column}), datediff(${day}, s.${column})
        from ${newest(table, clinical, day)} where s.person_id = ${Number(person)}
        order by s.encounter_id desc limit 1`)[0] ?? [
        person,
        null,
        null,
        null,
        null,
      ];
    const theirs = row(
      "etl.flat_hiv_summary_v15b",
      "is_clinical_encounter",
      "rtc_date",
    );
    const mine = row("o4.visit_state", "is_clinical", "return_date");
    differ.push({
      person,
      key: ask(
        `select made_key from amrs.o4_made_patients where person_id = ${Number(person)}`,
      )[0][0],
      on: x && y ? "both lists" : x ? "AMPATH's only" : "the walk's only",
      theirs,
      mine,
      why: reason(person, theirs, mine),
    });
  }
  // Beyond the lists: every patient's newest visit and return date, listed or not.
  const every = (table, clinical, column) =>
    new Map(
      ask(`select s.person_id, s.encounter_id, date(s.${column})
        from ${newest(table, clinical, day)} order by s.person_id, s.encounter_id`).map(
        ([person, visit, date]) => [person, `${visit}|${date}`],
      ),
    );
  const t = every(
    "etl.flat_hiv_summary_v15b",
    "is_clinical_encounter",
    "rtc_date",
  );
  const m = every("o4.visit_state", "is_clinical", "return_date");
  const all = {
    patients: new Set([...t.keys(), ...m.keys()]).size,
    differ: [...new Set([...t.keys(), ...m.keys()])].filter(
      (p) => t.get(p) !== m.get(p),
    ).length,
    undated: [...m.values()].filter((v) => v.endsWith("|null")).length,
  };
  return { dayText, ampath, ours, differ, all };
}

function say({ dayText, ampath, ours, differ, all }) {
  console.log(`\nMore than ${DAYS} days past the return date as of ${dayText}`);
  console.log(
    `  AMPATH's summary: ${ampath.rows.length} patients; ${ampath.median.toFixed(3)} s (median of 5; worst ${ampath.worst.toFixed(3)})`,
  );
  console.log(
    `  the walk's table: ${ours.rows.length} patients; ${ours.median.toFixed(3)} s (median of 5; worst ${ours.worst.toFixed(3)})`,
  );
  const unevidenced = ours.rows.filter((r) => r[5] === null || r[12] !== "1");
  const kept = ours.rows.filter((r) => r[7] !== r[1]).length;
  const dead = ours.rows.filter((r) => r[9] !== null).length;
  console.log(
    `  the walk's rows whose named answer does not stand or does not say that date: ${unevidenced.length}; answer from an earlier visit: ${kept}; death on record by that day: ${dead}`,
  );
  console.log(
    `  every patient with a clinical visit by that day, listed or not: ${all.patients}; newest visit or return date differs in ${all.differ}; the walk has no return date for ${all.undated}`,
  );
  console.log(
    `  patients that differ (in list, visit or date): ${differ.length}`,
  );
  for (const d of differ)
    console.log(
      `    ${d.key} (person ${d.person}), ${d.on}: AMPATH visit ${d.theirs[1]} of ${d.theirs[2]}, return ${d.theirs[3]}, ${d.theirs[4]} days; walk visit ${d.mine[1]} of ${d.mine[2]}, return ${d.mine[3]}, ${d.mine[4]} days. ${d.why}`,
    );
}

/** The patients whose return date was struck out alone after AMPATH's summary was built. */
function struckDays() {
  // change.mjs strikes out at the machine's own clock; the generator's strikes are all in the data's
  // years, before 1 June 2026.
  return ask(`select o.person_id, o.encounter_id,
      (select date(min(n.encounter_datetime)) - interval 1 day from amrs.encounter n
        where n.patient_id = o.person_id and n.voided = 0 and n.encounter_datetime > e.encounter_datetime)
    from amrs.obs o join amrs.encounter e on e.encounter_id = o.encounter_id and e.voided = 0
    where o.concept_id = 5096 and o.voided = 1 and o.date_voided > '2026-06-01'
      and not exists (select 1 from amrs.obs r where r.previous_version = o.obs_id)
    order by o.person_id`);
}

function fromRecord() {
  const t = process.hrtime.bigint();
  const table = new Map(
    ask(
      "select encounter_id, return_date, return_date_obs from o4.visit_state",
    ).map(([id, date, obs]) => [Number(id), `${date}|${obs}`]),
  );
  let visits = 0;
  let differ = 0;
  for (const facts of readAll("record").values())
    for (const row of walk(facts, KINDS_BY_NUMBER, REGIMENS)) {
      const d = row.returnDate;
      const date = d
        ? `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`
        : null;
      visits += 1;
      if (table.get(Number(row.record)) !== `${date}|${row.returnDateObs}`)
        differ += 1;
    }
  console.log(
    `The walk straight from the copy of the record, every patient: ${visits} visits, ${table.size} rows in the table; return date or its answer differs in ${differ} (${(Number(process.hrtime.bigint() - t) / 1e9).toFixed(1)} s)`,
  );
}

const html = (text) =>
  String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const table = (heads, rows) =>
  `<div class="wide"><table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>
${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("\n")}
</tbody></table></div>`;
const said = (date) =>
  date === null
    ? "none"
    : new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });

function page() {
  const main = both("2026-03-31");
  const theirs = new Map(main.ampath.rows.map((r) => [r[0], r]));
  const rows = main.ours.rows.slice(0, 50).map((r, i) => {
    const [person, visit, at, date, days, obs, value, from, fromAt, died] = r;
    const a = theirs.get(person);
    return [
      i + 1,
      `${html(r[10])}${died === null ? "" : `<br><strong>died ${said(died)}</strong>`}`,
      `${said(at)}<br><small>visit record ${visit}</small>`,
      said(date),
      days,
      `answer ${obs}: “return visit date = ${said(value)}”<br><small>${
        from === visit
          ? "recorded at this visit"
          : `recorded at the earlier visit of ${said(fromAt)}, record ${from}`
      }</small>`,
      !a ? "not listed" : a[3] === date ? "same" : said(a[3]),
      `<code>${html(CHART + r[11])}/chart</code>`,
    ];
  });
  const cases = struckDays().flatMap(([person, , day]) =>
    day === null
      ? []
      : both(day)
          .differ.filter((d) => d.person === person)
          .map((d) => [
            html(d.key),
            said(day),
            `${said(d.theirs[3])} (${d.theirs[4]} days past)`,
            `${said(d.mine[3])} (${d.mine[4]} days past)`,
            html(d.on),
            html(d.why),
          ]),
  );
  mkdirSync(PAGE, { recursive: true });
  writeFileSync(
    new URL("working-list.html", PAGE),
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Working list, made-up patients</title>
<style>
body{font:15px/1.45 system-ui,sans-serif;margin:1.5rem;color:#1a1a1a;background:#fff}
.made{border:2px solid #b35c00;background:#fff4e5;padding:.6rem .8rem;font-weight:600}
.wide{overflow-x:auto}
table{border-collapse:collapse;margin:.5rem 0 1.5rem}
th,td{border:1px solid #ccc;padding:.3rem .5rem;text-align:left;vertical-align:top}
th{background:#f2f2f2}
small{color:#555}
code{font-size:12px}
</style>
</head>
<body>
<h1>More than ${DAYS} days past the return date, as of 31 March 2026</h1>
<p class="made">MADE-UP PATIENTS ONLY. None of these people exists. Each is a varied copy of one of fourteen invented patients. This page is an experiment, not a part of the product, and no one should act on it.</p>
<p>${main.ours.rows.length} of 10,000 made-up patients are on the list; AMPATH’s summary lists ${main.ampath.rows.length}, and ${main.differ.length === 0 ? "no patient differs" : `${main.differ.length} patients differ`} between the two on this day. So many are on it only because the made-up visits are spread over ten years; a real clinic’s list would be far shorter. Below are the first 50, the most recently lapsed first. Each row names the recorded answer that decided it, so a person can open that visit. Nobody is taken off for a death or a transfer: the list is the return date alone.</p>
<p>The chart addresses are the form the chart would take. These patients exist only in a measurement database, so the addresses open nothing.</p>
${table(
  [
    "#",
    "Patient",
    "Newest visit",
    "Return date",
    "Days past",
    "The answer that decided it",
    "AMPATH’s summary says",
    "Chart’s address",
  ],
  rows,
)}
<h2>Where the two ways differ</h2>
<p>Three return dates were struck out alone after both tables were built. On 31 March 2026 none of these visits is the patient’s newest, so the lists agree. Asked as of the last day on which each was the newest visit, they differ:</p>
${table(["Patient", "As of", "AMPATH’s summary", "The walk", "Listed in", "Why"], cases)}
</body>
</html>
`,
  );
  console.log(
    `written: ${rows.length} rows and ${cases.length} differing cases`,
  );
}

const what = process.argv[2] ?? "2026-03-31";
if (what === "--struck") {
  for (const [person, visit, day] of struckDays()) {
    console.log(
      `\nPerson ${person}: the return date of visit record ${visit} struck out alone`,
    );
    if (day === null) console.log("  that visit is the newest: asked above");
    else say(both(day));
  }
} else if (what === "--record") fromRecord();
else if (what === "--page") page();
else {
  const result = both(what);
  say(result);
  for (const [name, list] of [
    ["ampath", result.ampath],
    ["walk", result.ours],
  ])
    writeFileSync(
      new URL(`step1-${name}-${what}.tsv`, OUT),
      list.rows.map((r) => r.join("\t")).join("\n") + "\n",
    );
}
