// One look, in a browser, at five forms: open, fill, save, reopen, compare, change two answers,
// save, reopen, and list the patient's observations. Made-up patients only, on the engine's Docker
// backend, through the engine's test site. Its findings are on docs/forms/reopened-forms-look.md.
//
// Before it: the backend reset (engine/harness/reset.sh), the concepts the forms name loaded
// (node engine/harness/forms-count-concepts.mjs), `node scripts/reopened-forms-look-site.mjs prepare`,
// and in engine/ `npm run forms-checks:build` then `npm run forms-checks:serve`.
//
//   LOOK_OUT=<folder for pictures and results> node scripts/reopened-forms-look.mjs [key...]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { FORMS } from "./reopened-forms-look-site.mjs";

const top = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(path.join(top, "engine/package.json"))(
  "@playwright/test",
);
const { fixtures } = await import(
  path.join(top, "engine/harness/forms-fixtures.mjs")
);

const SITE = `http://localhost:${process.env.FORMS_BROWSER_PORT ?? 4300}`;
const API = "http://localhost:8080/openmrs/ws/rest/v1";
const AUTH = `Basic ${Buffer.from("admin:Admin123").toString("base64")}`;
const out =
  process.env.LOOK_OUT ??
  path.join(top, "engine/test-results/reopened-forms-look");
mkdirSync(out, { recursive: true });

async function api(method, at, body) {
  const res = await fetch(`${API}${at}`, {
    method,
    headers: { Authorization: AUTH, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  if (res.status >= 300)
    throw new Error(`${method} ${at}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : undefined;
}

const fixed = await fixtures();

async function madeUp(form) {
  const file = JSON.parse(
    readFileSync(path.join(top, "forms/files", `${form.file}.json`), "utf8"),
  );
  const has = async (at) =>
    (await fetch(`${API}${at}`, { headers: { Authorization: AUTH } }))
      .status === 200;
  if (!(await has(`/encountertype/${file.encounterType}`)))
    await api("POST", "/encountertype", {
      uuid: file.encounterType,
      name: `Look ${form.key} type (AMPATH test data)`,
      description: "Synthetic test data",
    });
  if (!(await has(`/form/${form.record}`)))
    await api("POST", "/form", {
      uuid: form.record,
      name: form.title,
      version: file.version,
      encounterType: file.encounterType,
      published: true,
    });
  const { identifier } = await api(
    "POST",
    `/idgen/identifiersource/${fixed.source}/identifier`,
    {},
  );
  const patient = await api("POST", "/patient", {
    person: {
      names: [
        {
          givenName: "Synthetic",
          familyName: `Formslook${form.key.replace("-", "")}`,
        },
      ],
      gender: form.gender,
      birthdate: form.birthdate,
    },
    identifiers: [
      {
        identifier,
        identifierType: fixed.idType,
        location: fixed.location.uuid,
        preferred: true,
      },
    ],
  });
  const type = (
    await api("GET", "/visittype?v=custom:(uuid,name,retired)")
  ).results.find((t) => !t.retired && !t.name.startsWith("Test "));
  await api("POST", "/visit", {
    patient: patient.uuid,
    visitType: type.uuid,
    location: fixed.location.uuid,
    startDatetime: new Date(Date.now() - 3 * 3600_000).toISOString(),
  });
  return { file, patient: patient.uuid };
}

async function newPage(browser) {
  const context = await browser.newContext({
    baseURL: SITE,
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "Africa/Nairobi",
  });
  await context.request.get("/openmrs/ws/rest/v1/session", {
    headers: { Authorization: AUTH },
  });
  await context.request.post("/openmrs/ws/rest/v1/session", {
    data: { sessionLocation: fixed.location.uuid },
  });
  return context.newPage();
}

const panel = (page) => page.locator("[data-o4-form]");

async function unfold(page) {
  for (let i = 0; i < 80; i++) {
    const folded = page.locator(
      '[data-o4-section][data-o4-folded="true"] button[data-o4-fold]',
    );
    if (!(await folded.count())) return;
    await folded.first().click();
  }
}

async function ready(page) {
  await panel(page).waitFor({ timeout: 90_000 });
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-o4-form-state]")
        ?.getAttribute("data-o4-form-state") !== "opening" &&
      document.querySelector("[data-o4-question]"),
    null,
    { timeout: 90_000 },
  );
  await page.waitForTimeout(1500);
  await unfold(page);
}

async function openNew(page, form, patient) {
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Patient%20Summary`);
  await page
    .getByRole("button", { name: "Clinical forms" })
    .first()
    .click({ timeout: 60_000 });
  const search = page.getByRole("searchbox").last();
  await search.fill(form.title, { timeout: 60_000 });
  await page.getByText(form.title).last().click({ timeout: 60_000 });
  await ready(page);
}

async function openAgain(page, patient) {
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Visits`);
  await page
    .getByRole("tab", { name: "All encounters" })
    .click({ timeout: 60_000 });
  const line = page
    .getByRole("row")
    .filter({
      has: page.getByRole("button", { name: "Encounter table actions menu" }),
    })
    .first();
  await line
    .getByRole("button", { name: "Encounter table actions menu" })
    .click({ timeout: 60_000 });
  await page.getByText("Edit this encounter").click();
  await ready(page);
}

/** Every question on the screen with what its boxes hold, as a reader would see them. */
function readScreen(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("[data-o4-question]")].map((row) => {
      const inputs = [
        ...row.querySelectorAll("input, select, textarea"),
      ].filter((el) => el.closest("[data-o4-question]") === row);
      const value = [];
      let ownDate = "";
      for (const el of inputs) {
        if (el.id === `o4q-${row.getAttribute("data-o4-address")}-date`) {
          ownDate = el.value;
        } else if (el.type === "checkbox" || el.type === "radio") {
          if (el.checked)
            value.push(el.getAttribute("data-o4-answer") ?? el.value);
        } else if (el.value !== "") value.push(el.value);
      }
      // What a searched question holds is written beside its box, not in it.
      if (
        row.querySelector("[data-o4-results], [data-o4-search-status]") &&
        !value.length
      ) {
        const chosen = [...row.querySelectorAll("li, .cds--tag, p strong")]
          .filter((e) => !e.closest("[data-o4-results]"))
          .map((e) => e.textContent.trim());
        value.push(...chosen);
      }
      return {
        searched: !!row.querySelector(
          "[data-o4-results], [data-o4-search-status]",
        ),
        id: row.getAttribute("data-o4-question"),
        address: row.getAttribute("data-o4-address"),
        kind: row.getAttribute("data-o4-kind"),
        required: row.hasAttribute("data-o4-required"),
        readOnly:
          row.hasAttribute("data-o4-read-only") ||
          (inputs.length > 0 &&
            inputs.every((el) => el.readOnly || el.disabled)),
        refused: row.getAttribute("data-o4-refused") || "",
        refusal: [...row.querySelectorAll("[data-o4-refusal]")]
          .map((e) => e.textContent.trim())
          .join(" "),
        label: (row.querySelector("label, legend")?.textContent ?? "")
          .trim()
          .slice(0, 90),
        value: value.sort(),
        ownDate,
        controls: inputs.map((el) => `${el.tagName.toLowerCase()}:${el.type}`),
      };
    }),
  );
}

const YES = "a899b35c-1350-11df-a1f1-0026b9348838";
const NO = "a899b42e-1350-11df-a1f1-0026b9348838";
const NONE = "a899e0ac-1350-11df-a1f1-0026b9348838";
const HEP_B_POSITIVE = "a896f3a6-1350-11df-a1f1-0026b9348838";
/** Answers chosen by hand, so that the form's own rules are not set against each other. */
const CHOSEN = {
  "anc-initial": { hepB: HEP_B_POSITIVE },
  "anc-return": { hepB: HEP_B_POSITIVE },
  "pnc-initial": { hepB: HEP_B_POSITIVE },
  "pnc-return": { hepB: HEP_B_POSITIVE },
  "paed-return": {
    onTbProphylaxis: NO,
    onTbTreatment: NO,
    tbpropplan: NONE,
    tbTreatmentPlan: NONE,
  },
};
/** The two questions the server is expected to refuse on the ANC and PNC forms. */
const REFUSED_BY_SERVER = ["urineMiscroscopy", "hpvProphy"];

const day = (from) =>
  new Date(Date.now() + from * 86400_000).toISOString().slice(0, 10);
const TRIES = {
  date: [day(-1), day(14), day(-30), day(-200), day(0), day(90)],
  number: ["2", "37", "60", "120", "1", "10", "98", "0", "3000"],
  text: ["Made-up words", "0712345678", "12"],
};

const rowAt = (page, address) =>
  page.locator(`[data-o4-question][data-o4-address="${address}"]`).first();

async function refusedNow(row) {
  return ((await row.getAttribute("data-o4-refused")) ?? "")
    .replace(/\brequired\b/g, "")
    .trim();
}

/** Gives one question an answer the form itself does not refuse, or says why it has none. */
async function answer(page, q, chosen) {
  const row = rowAt(page, q.address);
  const n = Number(q.address.split("#")[1] ?? 0);
  const control = q.controls[0];
  let said = "";
  // A question found by searching: type, and take the first thing offered.
  if (await row.locator("[data-o4-results], [data-o4-search-status]").count()) {
    const before = (await row.innerText()).trim();
    for (const words of ["mal", "para", "a"]) {
      await row.locator("input").first().fill(words);
      const first = row.locator("[data-o4-result]").first();
      if (
        await first.waitFor({ timeout: 8000 }).then(
          () => true,
          () => false,
        )
      ) {
        await (
          (await first.locator("button").count())
            ? first.locator("button").first()
            : first
        ).click();
        return "";
      }
    }
    return `nothing found by searching (${before.slice(0, 60)})`;
  }
  const keep = async () => {
    await page.waitForTimeout(40);
    if (!(await row.count())) return true;
    if (!(await refusedNow(row))) return true;
    said = (await row.locator("[data-o4-refusal]").allTextContents()).join(" ");
    return false;
  };
  if (control.startsWith("select")) {
    const select = row.locator("select").first();
    let options = await select
      .locator("option")
      .evaluateAll((o) =>
        o.filter((x) => x.value && !x.disabled).map((x) => x.value),
      );
    if (!options.length) return "no option offered";
    if (chosen && options.includes(chosen)) options = [chosen];
    else if (n) options = [...options.slice(n), ...options.slice(0, n)];
    for (const value of options) {
      await select.selectOption(value);
      await select.blur();
      if (await keep()) return "";
    }
    await select.selectOption("");
    return said;
  }
  if (control === "input:checkbox" || control === "input:radio") {
    const boxes = await row
      .locator("input[data-o4-answer], input[type=radio]")
      .all();
    let order = boxes;
    if (chosen)
      for (const box of boxes)
        if ((await box.getAttribute("data-o4-answer")) === chosen)
          order = [box];
    for (const box of order.slice(0, 6)) {
      if (await box.isDisabled()) continue;
      await box.focus();
      await page.keyboard.press("Space");
      if (await keep()) return "";
      await page.keyboard.press("Space");
    }
    return said || "no box could be ticked";
  }
  const box = row.locator("input, textarea").first();
  // Worked out by the form since the screen was read: not the reader's to type.
  if (!(await box.isEditable())) return "";
  const numeric =
    /number|decimal/.test(q.kind) ||
    (q.kind !== "text" && /Number of|Frequency|\(.*\)$/.test(q.label));
  const kind = control === "input:date" ? "date" : numeric ? "number" : "text";
  const tries = [...TRIES[kind]];
  if (control === "input:datetime-local")
    tries.splice(0, tries.length, `${day(-1)}T09:00`);
  for (const value of tries) {
    await box.fill(n && kind === "number" ? String(Number(value) + n) : value);
    await box.blur();
    if (await keep()) return "";
  }
  await box.fill("");
  await box.blur();
  return said;
}

/** An answer's own date, where the question asks for one. */
async function dateAnswer(page, address) {
  const own = page.locator(`[id="o4q-${address}-date"]`);
  if ((await own.count()) && !(await own.inputValue())) {
    await own.fill(day(-1));
    await own.blur();
  }
}

async function fill(page, chosen, already = 0) {
  const gaveUp = {};
  const searched = new Set();
  let rowsAdded = already;
  for (let pass = 0; pass < 8; pass++) {
    await unfold(page);
    let did = 0;
    // A row for every repeating group, then a second one in the first.
    if (rowsAdded < 2 && pass === 1) {
      for (const add of await page.locator('[data-o4-action="addRow"]').all()) {
        if (!(await add.isVisible()) || !(await add.isEnabled())) continue;
        await add.click();
        did++;
      }
      rowsAdded = 1;
    } else if (rowsAdded < 2 && pass === 2) {
      const add = page.locator('[data-o4-action="addRow"]').first();
      if (await add.count()) {
        await add.click();
        did++;
      }
      rowsAdded = 2;
    }
    for (const own of await page
      .locator('input[type=date][id^="o4q-"][id$="-date"]')
      .all())
      if (!(await own.inputValue())) {
        await own.fill(day(-1));
        await own.blur();
        did++;
      }
    for (const q of await readScreen(page)) {
      if (!q.controls.length || q.readOnly || gaveUp[q.address]) continue;
      const wanted = chosen[q.id];
      if (
        q.value.length &&
        !q.refused.replace("required", "") &&
        (!wanted || q.value.includes(wanted))
      )
        continue;
      if (!(await rowAt(page, q.address).count())) continue;
      if (q.searched && searched.has(q.address)) continue;
      if (q.searched) searched.add(q.address);
      const why = await answer(page, q, wanted);
      if (why) gaveUp[q.address] = `${q.label}: ${why}`;
      else did++;
      await dateAnswer(page, q.address);
    }
    if (!did) break;
  }
  return { gaveUp, rowsAdded };
}

const messages = (page) =>
  page.evaluate(() => {
    const all = document.querySelectorAll(
      "[data-o4-banner], [data-o4-outcome], [data-o4-held-reason]:not([hidden]), [data-o4-refusal], .cds--actionable-notification, .cds--toast-notification",
    );
    return [
      ...new Set(
        [...all]
          .map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim())
          .filter(Boolean),
      ),
    ];
  });

async function save(page) {
  const answered = page
    .waitForResponse(
      (r) =>
        /\/ws\/rest\/v1\/(encounter|obs)/.test(r.url()) &&
        r.request().method() === "POST",
      { timeout: 45_000 },
    )
    .catch(() => null);
  await page.locator('[data-o4-action="save"]').click();
  const response = await answered;
  await page.waitForTimeout(4000);
  const sent = response ? response.status() : null;
  const said = await messages(page);
  let server = "";
  if (sent >= 300) server = (await response.text()).slice(0, 600);
  return { status: sent, server, said };
}

function compare(before, after) {
  const map = (rows) =>
    new Map(rows.filter((r) => r.controls.length).map((r) => [r.address, r]));
  const a = map(before);
  const b = map(after);
  const diffs = [];
  for (const address of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(address);
    const y = b.get(address);
    const was = JSON.stringify([x?.value ?? [], x?.ownDate ?? ""]);
    const is = JSON.stringify([y?.value ?? [], y?.ownDate ?? ""]);
    if (was !== is || !x !== !y)
      diffs.push({
        address,
        label: (x ?? y).label,
        was,
        is,
        shownAfter: !!y,
        shownBefore: !!x,
      });
  }
  return diffs;
}

/** Which questions the file's own hide rules would show, worked out here and not by the engine. */
function judgeShown(file, rows, form) {
  // A worked-out answer is written on the screen in words: read back to its concept.
  const concepts = new Map();
  const words = (node) => {
    for (const a of node.questionOptions?.answers ?? [])
      concepts.set(`${node.id}|${a.label}`, a.concept);
    node.questions?.forEach(words);
  };
  for (const page of file.pages)
    for (const s of page.sections) s.questions.forEach(words);
  const values = new Map();
  for (const r of rows) {
    if (!r.value.length) continue;
    const read = r.value.map((v) => concepts.get(`${r.id}|${v}`) ?? v);
    if (
      r.address.includes("#") ||
      r.kind === "repeating" ||
      r.kind === "multiCheckbox"
    )
      values.set(r.id, [...(values.get(r.id) ?? []), ...read]);
    else
      values.set(
        r.id,
        /number|decimal/.test(r.kind) ? Number(read[0]) : read[0],
      );
  }
  const isEmpty = (v) =>
    v === undefined ||
    v === null ||
    v === "" ||
    (Array.isArray(v) && !v.length);
  const list = (v) => (Array.isArray(v) ? v : isEmpty(v) ? [] : [v]);
  const scope = {
    isEmpty,
    // As AMPATH's own functions read: a single member is looked for as it is, an empty list is held.
    arrayContains: (a, b) =>
      Array.isArray(b)
        ? b.every((m) => list(a).includes(m))
        : list(a).includes(b),
    arrayContainsAny: (a, b) => list(b).some((m) => list(a).includes(m)),
    includes: (a, m) => list(a).includes(m),
    sex: form.gender,
    age: Math.floor((Date.now() - Date.parse(form.birthdate)) / 31_557_600_000),
  };
  const expected = new Map();
  const unjudged = new Set();
  const all = [];
  const collect = (node) => {
    if (node.id) all.push(node.id);
    node.questions?.forEach(collect);
  };
  for (const page of file.pages)
    for (const s of page.sections) s.questions.forEach(collect);
  const hides = (node) => {
    const h = node.hide;
    // The other writing of a rule: hidden unless the named question holds one of these.
    if (h?.field)
      return !list(values.get(h.field)).some((v) => list(h.value).includes(v));
    const text = h?.hideWhenExpression;
    if (!text) return false;
    const names = [
      ...new Set(
        text.replace(/'[^']*'|"[^"]*"/g, "").match(/(?<![.\w])[A-Za-z_]\w*/g) ??
          [],
      ),
    ];
    const free = names.filter(
      (n) =>
        !(n in scope) && !["true", "false", "undefined", "null"].includes(n),
    );
    if (free.some((n) => !all.includes(n))) return "unknown";
    try {
      const all_ = { ...scope };
      for (const n of free) all_[n] = values.get(n) ?? "";
      return Boolean(
        new Function(...Object.keys(all_), `return (${text});`)(
          ...Object.values(all_),
        ),
      );
    } catch {
      return "unknown";
    }
  };
  const walk = (node, over, inRows = false) => {
    const rows_ = inRows || node.questionOptions?.rendering === "repeating";
    const own = hides(node);
    const hidden =
      over === true || own === true
        ? true
        : over === "unknown" || own === "unknown"
          ? "unknown"
          : false;
    if (node.questions) node.questions.forEach((q) => walk(q, hidden, rows_));
    if (node.id && node.questionOptions && !node.questions) {
      if (hidden === "unknown") unjudged.add(node.id);
      else if (!(inRows && !hidden && !rows.some((r) => r.id === node.id)))
        expected.set(node.id, expected.get(node.id) || !hidden);
    }
  };
  for (const page of file.pages)
    for (const section of page.sections) {
      const over = [hides(page), hides(section)];
      const start = over.includes(true)
        ? true
        : over.includes("unknown")
          ? "unknown"
          : false;
      section.questions.forEach((q) => walk(q, start));
    }
  const shown = new Set(rows.map((r) => r.id));
  return {
    shouldNotBe: [...expected]
      .filter(([id, yes]) => !yes && shown.has(id))
      .map(([id]) => id),
    missing: [...expected]
      .filter(([id, yes]) => yes && !shown.has(id))
      .map(([id]) => id),
    judged: expected.size,
    unjudged: [...unjudged],
  };
}

async function observations(patient) {
  // The server gives at most a hundred at a time.
  const held = [];
  for (let start = 0; ; start += 100) {
    const page = await api(
      "GET",
      `/obs?patient=${patient}&v=full&limit=100&startIndex=${start}`,
    );
    held.push(...page.results);
    if (page.results.length < 100) break;
  }
  const seen = new Map();
  for (const o of held) {
    const value =
      typeof o.value === "object" && o.value ? o.value.uuid : o.value;
    const key = JSON.stringify([
      o.concept.uuid,
      value,
      o.obsGroup?.uuid ?? null,
    ]);
    seen.set(key, [
      ...(seen.get(key) ?? []),
      { concept: o.concept.display, value, path: o.formFieldPath },
    ]);
  }
  const twice = [...seen.values()].filter((list) => list.length > 1);
  const byPath = new Map();
  for (const o of held)
    if (o.formFieldPath)
      byPath.set(o.formFieldPath, (byPath.get(o.formFieldPath) ?? 0) + 1);
  return {
    count: held.length,
    groups: held.filter((o) => o.groupMembers?.length).length,
    twice,
    pathsHeldMoreThanOnce: [...byPath].filter(([, n]) => n > 1),
  };
}

/** Changes two answers already saved: the first number and the first list with another choice. */
async function change(page, chosen) {
  const changed = [];
  const rows = await readScreen(page);
  const usable = (r) =>
    r.value.length === 1 &&
    !r.readOnly &&
    !(r.id in chosen) &&
    !r.address.includes("#");
  for (const q of rows.filter(
    (r) => usable(r) && /number|decimal/.test(r.kind),
  )) {
    const box = rowAt(page, q.address).locator("input").first();
    const next = String(Number(q.value[0]) + 1);
    await box.fill(next);
    await box.blur();
    await page.waitForTimeout(100);
    if (await refusedNow(rowAt(page, q.address))) {
      await box.fill(q.value[0]);
      await box.blur();
      continue;
    }
    changed.push({
      address: q.address,
      label: q.label,
      from: q.value[0],
      to: next,
    });
    break;
  }
  for (const q of rows.filter(
    (r) => usable(r) && r.controls[0]?.startsWith("select"),
  )) {
    const select = rowAt(page, q.address).locator("select").first();
    if (!(await select.count())) continue;
    const other = (
      await select
        .locator("option")
        .evaluateAll((o) =>
          o.filter((x) => x.value && !x.disabled).map((x) => x.value),
        )
    ).find((v) => v !== q.value[0]);
    if (!other) continue;
    await select.selectOption(other);
    await select.blur();
    await page.waitForTimeout(100);
    if (await refusedNow(rowAt(page, q.address))) {
      await select.selectOption(q.value[0]);
      continue;
    }
    changed.push({
      address: q.address,
      label: q.label,
      from: q.value[0],
      to: other,
    });
    break;
  }
  return changed;
}

async function look(browser, form) {
  const { file, patient } = await madeUp(form);
  const chosen = CHOSEN[form.key];
  const page = await newPage(browser);
  const found = { key: form.key, file: form.file, patient, console: [] };
  page.on("pageerror", (e) => found.console.push(e.message.slice(0, 200)));
  const shot = async (name) =>
    page.screenshot({ path: path.join(out, `${form.key}-${name}.png`) });
  try {
    await openNew(page, form, patient);
    found.onOpening = await messages(page);
    await shot("1-opened");
    const atOpening = await readScreen(page);
    found.shownAtOpening = judgeShown(file, atOpening, form);
    found.shownAtOpening.rows = atOpening.length;

    const filled = await fill(page, chosen);
    found.gaveUp = filled.gaveUp;
    found.rowsAdded = filled.rowsAdded;
    let before = await readScreen(page);
    found.firstSave = await save(page);
    await shot("2-first-save");
    // A form that holds the save back sends nothing: what it then shows is answered again.
    for (let round = 0; round < 3 && found.firstSave.status === null; round++) {
      found.heldFirst ??= found.firstSave.said;
      const again = await fill(page, chosen, 2);
      found.gaveUp = { ...found.gaveUp, ...again.gaveUp };
      found.rowsAdded = Math.max(found.rowsAdded, again.rowsAdded);
      before = await readScreen(page);
      found.firstSave = await save(page);
    }
    if (found.firstSave.status === null || found.firstSave.status >= 300) {
      for (const id of REFUSED_BY_SERVER) {
        const row = page.locator(`[data-o4-question="${id}"]`).first();
        if (!(await row.count())) continue;
        if (await row.locator("select").count())
          await row.locator("select").first().selectOption("");
        else {
          await row.locator("input, textarea").first().fill("");
          await row.locator("input, textarea").first().blur();
        }
        found.cleared = [...(found.cleared ?? []), id];
      }
      before = await readScreen(page);
      found.secondSave = await save(page);
      await shot("3-second-save");
    }
    found.rows = before;
    found.shownFilled = judgeShown(file, before, form);
    found.entered = before.filter((r) => r.value.length).length;
    found.inRows = before
      .filter((r) => r.value.length && r.address.includes("#"))
      .map((r) => r.address);

    await openAgain(page, patient);
    await shot("4-reopened");
    let after = await readScreen(page);
    found.reopened = compare(before, after);
    found.onReopening = await messages(page);
    found.shownReopened = judgeShown(file, after, form);
    found.observations = await observations(patient);

    found.changed = await change(page, chosen);
    before = await readScreen(page);
    found.changeSave = await save(page);
    await openAgain(page, patient);
    await shot("5-reopened-after-change");
    after = await readScreen(page);
    found.reopenedAfterChange = compare(before, after);
    found.observationsAfterChange = await observations(patient);
  } catch (e) {
    found.stopped = String(e.message).slice(0, 700);
    await shot("stopped").catch(() => {});
  }
  writeFileSync(
    path.join(out, `${form.key}.json`),
    JSON.stringify(found, null, 2),
  );
  await page.context().close();
  return found;
}

const only = process.argv.slice(2);
const browser = await chromium.launch();
for (const form of FORMS.filter((f) => !only.length || only.includes(f.key))) {
  const found = await look(browser, form);
  console.log(
    form.key,
    JSON.stringify({
      stopped: found.stopped,
      entered: found.entered,
      first: found.firstSave?.status,
      second: found.secondSave?.status,
      diffs: found.reopened?.length,
      diffsAfter: found.reopenedAfterChange?.length,
      obs: found.observations?.count,
      twice: found.observations?.twice.length,
      changed: found.changed?.length,
    }),
  );
}
await browser.close();
