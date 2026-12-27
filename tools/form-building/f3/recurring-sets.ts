// Step F3 of docs/design/form-building.md: which sets of questions recur across AMPATH's
// form files, and how far the copies have drifted. It reads and prints; it writes nothing,
// and no text read from a form is ever run.
//
//   node tools/form-building/f3/recurring-sets.ts            the summary and the loose sets
//   node tools/form-building/f3/recurring-sets.ts --strict   the strict sets as well
//   node tools/form-building/f3/recurring-sets.ts --detail 3 loose set 3, every difference
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

type Json = any;
const root = path.resolve(import.meta.dirname, '../../..');
const read = (p: string): Json =>
  JSON.parse(readFileSync(path.join(root, p), 'utf8').replace(/^\uFEFF/, ''));

const MIN_SIZE = 2; // a set has at least two different concepts
const LOOSE = 0.5; // loose definition: shared / combined concepts, at least this
const TEST_ONLY = ['test.json', 'test tb.json']; // left out altogether
// Concepts a definition page under docs/reports/moh-731/ reads (AMPATH's concept numbers).
const TERM_CONCEPTS = [5096, 1255, 1250, 1088, 2154, 2157, 1285, 1596, 9082, 1570];

const dictionary: Record<string, Json> = read(
  'engine/harness/forms-dictionary/ampath-dictionary.json',
).concepts;
const inUse = new Set<string>(
  Object.values<Json>(read('forms/forms.json').forms).map((f) => f.file),
);

// A form's family: its file name without the version. A "test form" joins its base form.
const familyOf = (file: string): string =>
  file
    .toLowerCase()
    .replace(/\.json$/, '')
    .replace(/ v?\d+\.\d+$/, '')
    .replace(' test form', ' form');
const versionOf = (file: string): number[] =>
  (/ v?(\d+)\.(\d+)\.json$/.exec(file)?.slice(1) ?? ['0', '0']).map(Number);

type Question = {
  key: string; // the concept, or the kind of the encounter's own field
  label: string;
  position: number;
  answers: string; // the answer concepts offered, sorted
  answerText: string; // their labels, in order
  required: string;
  hide: string;
  validators: string;
  drawing: string;
};
type Container = {
  file: string;
  where: string;
  questions: Question[];
  keys: string[];
};

const stable = (v: unknown): string => {
  if (v === undefined || v === null || v === '' || v === false || v === 'false') return '';
  if (Array.isArray(v)) return v.length ? `[${v.map(stable).join(',')}]` : '';
  if (typeof v === 'object')
    return `{${Object.entries(v as object)
      .filter(([k, x]) => k !== 'message' && stable(x) !== '') // unset and empty are alike
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, x]) => `${k}:${stable(x)}`)
      .join(',')}}`;
  return String(v).replace(/\s+/g, '').replace(/"/g, "'");
};

const keyOf = (q: Json): string | null => {
  const o = q.questionOptions ?? {};
  if (['encounterDatetime', 'encounterLocation', 'encounterProvider'].includes(q.type))
    return q.type;
  if (q.type === 'personAttribute' && o.attributeType) return `attribute:${o.attributeType}`;
  const c = typeof o.concept === 'string' ? o.concept.trim() : '';
  // "concept needed" and other broken identifiers name nothing.
  return /^[0-9a-fA-F-]{36}$/.test(c) || /^\d+A+$/.test(c) || /^CIEL:\d+$/.test(c) ? c : null;
};

let unnamed = 0;
const containers: Container[] = [];
const asked = new Map<string, Question[]>(); // every question of each file, in order
const files = readdirSync(path.join(root, 'forms/files'))
  .filter((f) => f.endsWith('.json') && !TEST_ONLY.includes(f))
  .sort();
const subForms: { file: string; names: string[]; referencing: number }[] = [];

for (const file of files) {
  const form = read(`forms/files/${file}`);
  const ids = new Map<string, string>(); // question identifier -> concept, for rules
  const all = (q: Json): Json[] => [q, ...(q.questions ?? []).flatMap(all)];
  const questions: Json[] = (form.pages ?? []).flatMap((p: Json) =>
    (p.sections ?? []).flatMap((s: Json) => (s.questions ?? []).flatMap(all)),
  );
  for (const q of questions) if (q.id && keyOf(q)) ids.set(q.id, keyOf(q) as string);
  if (form.referencedForms?.length)
    subForms.push({
      file,
      names: form.referencedForms.map((r: Json) => r.formName),
      referencing: [...(form.pages ?? []), ...questions].filter((x: Json) => x.reference).length,
    });
  // A rule names other questions by identifier; two forms' identifiers differ, so each is
  // replaced by its concept before rules are compared. The text is only compared.
  const rule = (v: unknown): string => stable(v).replace(/[A-Za-z_]\w*/g, (w) => ids.get(w) ?? w);

  let position = 0;
  const walk = (list: Json[], hides: string[], where: string): Question[] => {
    const out: Question[] = [];
    for (const q of list) {
      const own = q.hide ? [...hides, rule(q.hide)] : hides;
      if (q.questions) {
        const inner = walk(q.questions, own, `${where} / ${q.label ?? 'group'}`);
        add(`${where} / ${q.label ?? 'group'}`, inner);
        out.push(...inner);
        continue;
      }
      const key = keyOf(q);
      if (!key) {
        if (q.type === 'obs') unnamed++;
        continue;
      }
      const o = q.questionOptions ?? {};
      const answers: Json[] = o.answers ?? [];
      out.push({
        key,
        label: String(q.label ?? '').trim(),
        position: position++,
        answers: [...new Set(answers.map((a) => String(a.concept ?? a.value ?? a.label)))]
          .sort()
          .join(' '),
        answerText: answers.map((a) => String(a.label ?? '').trim()).join(' | '),
        required: stable(q.required),
        hide: own.join(' & '),
        validators: [
          (q.validators ?? []).map(rule).sort().join(' '),
          o.min ? `min ${String(o.min)}` : '',
          o.max ? `max ${String(o.max)}` : '',
        ]
          .filter(Boolean)
          .join(' '),
        drawing: `${String(q.type)}/${String(o.rendering)}`,
      });
    }
    return out;
  };
  const add = (where: string, qs: Question[]): void => {
    const keys = [...new Set(qs.map((q) => q.key))].sort();
    if (keys.length >= MIN_SIZE) containers.push({ file, where, questions: qs, keys });
  };
  for (const p of form.pages ?? [])
    for (const s of p.sections ?? []) {
      const hides = [p.hide, s.hide].filter(Boolean).map(rule);
      const where = `${String(p.label)} / ${String(s.label)}`;
      const inSection = walk(s.questions ?? [], hides, where);
      asked.set(file, [...(asked.get(file) ?? []), ...inSection]);
      add(where, inSection);
    }
}

const jaccard = (a: string[], b: string[]): number => {
  const shared = a.filter((k) => b.includes(k)).length;
  return shared / (a.length + b.length - shared);
};
const newer = (a: string, b: string): number => {
  const [x, y] = [versionOf(a), versionOf(b)];
  return (
    Number(inUse.has(b)) - Number(inUse.has(a)) ||
    y[0]! - x[0]! ||
    y[1]! - x[1]! ||
    a.localeCompare(b)
  );
};

type SetFound = {
  core: string[]; // concepts in at least half the copies
  copies: Container[]; // one for each family
  families: string[];
  used: number; // how many of the forms in use hold a copy
};

// Containers with exactly the same concepts, the most widespread first.
const exact = new Map<string, Container[]>();
for (const c of containers)
  exact.set(c.keys.join(' '), [...(exact.get(c.keys.join(' ')) ?? []), c]);
const families = (cs: Container[]): number => new Set(cs.map((c) => familyOf(c.file))).size;
const groups = [...exact.entries()].sort(
  ([a, x], [b, y]) => families(y) - families(x) || y.length - x.length || a.localeCompare(b),
);

const toSet = (members: Container[], seed: string[]): SetFound => {
  // One copy a family, from the version in use, else the latest; within it, the section or
  // group nearest the seed. So a form's earlier versions are never counted as reuse.
  const byFamily = new Map<string, Container[]>();
  for (const c of members)
    byFamily.set(familyOf(c.file), [...(byFamily.get(familyOf(c.file)) ?? []), c]);
  const copies = [...byFamily.values()].map(
    (cs) =>
      cs.sort((a, b) => newer(a.file, b.file) || jaccard(b.keys, seed) - jaccard(a.keys, seed))[0]!,
  );
  copies.sort((a, b) => a.file.localeCompare(b.file));
  const count = new Map<string, number>();
  for (const c of copies) for (const k of c.keys) count.set(k, (count.get(k) ?? 0) + 1);
  const core = [...count].filter(([, n]) => n * 2 >= copies.length).map(([k]) => k);
  const at = (k: string): number =>
    copies.flatMap((c) => c.questions).find((q) => q.key === k)!.position;
  core.sort((a, b) => at(a) - at(b));
  return {
    core,
    copies,
    families: copies.map((c) => familyOf(c.file)),
    used: copies.filter((c) => inUse.has(c.file)).length,
  };
};
const widest = (a: SetFound, b: SetFound): number =>
  b.families.length - a.families.length || b.used - a.used || b.core.length - a.core.length;

const strict = groups
  .filter(([, cs]) => families(cs) >= 2)
  .map(([k, cs]) => toSet(cs, k.split(' ')))
  .sort(widest);

// Loose: each exact group joins the first earlier group whose concepts it half shares
// (and at least two of them), else starts its own.
const clusters: { seed: string[]; members: Container[] }[] = [];
for (const [k, cs] of groups) {
  const keys = k.split(' ');
  const home = clusters.find(
    (c) =>
      jaccard(keys, c.seed) >= LOOSE && keys.filter((x) => c.seed.includes(x)).length >= MIN_SIZE,
  );
  if (home) home.members.push(...cs);
  else clusters.push({ seed: keys, members: [...cs] });
}
const loose = clusters
  .filter((c) => families(c.members) >= 2)
  .map((c) => toSet(c.members, c.seed))
  .filter((s) => s.core.length >= MIN_SIZE)
  .sort(widest);

// How the copies differ.
const plain = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const asText = (s: string): string => s;
// A rule's text with each concept's identifier written as its name, for reading only.
const named = (r: string): string =>
  r.replace(/[0-9a-f]{8}-[0-9a-f-]{27}|\d+A{5,}/g, (k) => (dictionary[k] ? `[${name(k)}]` : k));
type Aspect = [string, 'recorded' | 'wording', (q: Question) => string, (q: Question) => string];
const aspects: Aspect[] = [
  ['answers offered', 'recorded', (q) => q.answers, (q) => q.answerText || '(none)'],
  ['required', 'recorded', (q) => q.required, (q) => (q.required ? 'required' : 'not required')],
  ['hide rule', 'recorded', (q) => q.hide, (q) => (q.hide ? named(q.hide) : 'always shown')],
  [
    'validators and limits',
    'recorded',
    (q) => q.validators,
    (q) => (q.validators ? named(q.validators) : 'none'),
  ],
  ['label', 'wording', (q) => plain(q.label), (q) => q.label || '(no label)'],
  ['answer wording', 'wording', (q) => plain(q.answerText), (q) => q.answerText],
  ['drawn as', 'wording', (q) => asText(q.drawing), (q) => q.drawing],
];
const RANK = [...aspects.map((a) => a[0])];
type Difference = {
  aspect: string;
  grade: string;
  key: string;
  example: string;
};
type Drift = {
  grade: 'identical' | 'wording' | 'recorded';
  aspects: string[];
  differences: Difference[];
};

const name = (key: string): string => {
  const d = dictionary[key];
  return (d?.names?.fullySpecified ?? Object.values<string>(d?.names ?? {})[0] ?? key).trim();
};
const short = (f: string): string =>
  familyOf(f)
    .replace(/^poc /, '')
    .replace(/ (encounter )?form$/, '');
const clip = (s: string): string => (s.length > 90 ? `${s.slice(0, 87)}...` : s);
// Two long texts are shown from just before the place where they first differ.
const apart = (x: string, y: string): [string, string] => {
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  const from = x.length > 90 || y.length > 90 ? Math.max(0, i - 30) : 0;
  const cut = (s: string): string => clip((from ? '...' : '') + s.slice(from));
  return [cut(x), cut(y)];
};

const drift = (s: SetFound): Drift => {
  const found: Difference[] = [];
  const of = (c: Container, k: string): Question | undefined =>
    c.questions.find((q) => q.key === k);
  for (const k of s.core) {
    const having = s.copies.filter((c) => of(c, k));
    for (const [aspect, grade, value, shown] of aspects) {
      const values = new Set(having.map((c) => value(of(c, k)!)));
      if (values.size < 2) continue;
      const a = having[0]!;
      const b = having.find((c) => value(of(c, k)!) !== value(of(a, k)!))!;
      let [x, y] = [shown(of(a, k)!), shown(of(b, k)!)];
      if (aspect === 'answers offered') {
        const [p, q] = [of(a, k)!.answers.split(' '), of(b, k)!.answers.split(' ')];
        const only = (m: string[], n: string[]): string => {
          const extra = m.filter((v) => v && !n.includes(v)).map(name);
          return extra.length
            ? `alone offers ${extra.slice(0, 3).join(', ')}${extra.length > 3 ? ` and ${String(extra.length - 3)} more` : ''}`
            : 'offers nothing extra';
        };
        [x, y] = [
          `${String(p.filter(Boolean).length)} answers, ${only(p, q)}`,
          `${String(q.filter(Boolean).length)} answers, ${only(q, p)}`,
        ];
      }
      [x, y] = apart(x, y);
      found.push({
        aspect,
        grade,
        key: k,
        example: `${name(k)}: ${aspect} (${String(values.size)} shapes): ${short(a.file)}: "${x}"; ${short(b.file)}: "${y}"`,
      });
    }
  }
  const sets = new Set(s.copies.map((c) => c.keys.join(' ')));
  if (sets.size > 1) {
    const lengths = s.copies.map((c) => c.keys.length);
    found.push({
      aspect: 'which questions',
      grade: 'recorded',
      key: '',
      example: `which questions: ${String(sets.size)} different sets of concepts, from ${String(Math.min(...lengths))} to ${String(Math.max(...lengths))} of them`,
    });
  }
  const orders = new Set(
    s.copies
      .map((c) =>
        s.core
          .filter((k) => of(c, k))
          .sort((a, b) => of(c, a)!.position - of(c, b)!.position)
          .map((k) => s.core.indexOf(k)),
      )
      .filter((o) => o.some((v, i) => i > 0 && v < o[i - 1]!))
      .map(String),
  );
  if (orders.size)
    found.push({
      aspect: 'order',
      grade: 'wording',
      key: '',
      example: 'order: the copies do not ask them in the same order',
    });
  const rank = (d: Difference): number =>
    RANK.includes(d.aspect) ? RANK.indexOf(d.aspect) : d.aspect === 'which questions' ? 3.5 : 9;
  found.sort((a, b) => rank(a) - rank(b));
  return {
    grade: found.some((d) => d.grade === 'recorded')
      ? 'recorded'
      : found.length
        ? 'wording'
        : 'identical',
    aspects: [...new Set(found.map((d) => d.aspect))],
    differences: found,
  };
};
// The three most telling: one of each aspect first, what is recorded before wording.
const telling = (d: Drift): string[] => {
  const first = d.differences.filter(
    (x, i) => d.differences.findIndex((y) => y.aspect === x.aspect) === i,
  );
  return [...first, ...d.differences.filter((x) => !first.includes(x))]
    .slice(0, 3)
    .map((x) => x.example);
};
const termRead = (s: SetFound): number[] =>
  TERM_CONCEPTS.filter((n) =>
    s.core.some(
      (k) =>
        dictionary[k]?.exportConceptId === n ||
        k === `${String(n)}${'A'.repeat(36 - String(n).length)}`,
    ),
  );

process.stdout.on('error', () => process.exit(0));
const say = (s = ''): void => void process.stdout.write(`${s}\n`);
const cell = (s: string): string => s.replaceAll('|', '/').replaceAll('\n', ' ');
const order = [...new Set(files.map(familyOf))].sort();
const numbers = (s: SetFound): string => {
  const n = s.families.map((f) => order.indexOf(f) + 1).sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < n.length; i++) {
    let j = i;
    while (n[j + 1] === n[j]! + 1) j++;
    out.push(j > i + 1 ? `${String(n[i])}-${String(n[j])}` : n.slice(i, j + 1).join(' '));
    i = j;
  }
  return out.join(' ');
};
// A shape is one combination of the set's concepts and of everything compared about them.
const shapesOf = (s: SetFound): number =>
  new Set(
    s.copies.map((c) =>
      s.core
        .flatMap((k) => c.questions.filter((q) => q.key === k).slice(0, 1))
        .map((q) => [q.key, ...aspects.map((a) => a[2](q))].join('~'))
        .concat(c.keys)
        .join('^'),
    ),
  ).size;
const table = (sets: SetFound[], prefix: string): void => {
  say(
    '| Set | Questions (concepts) | n | Forms | In use | Shapes | Copies | What differs | Term | Which forms (numbers) |',
  );
  say('|---|---|--:|--:|--:|--:|---|---|---|---|');
  sets.forEach((s, i) => {
    const d = drift(s);
    const label = (k: string): string =>
      cell(clip(s.copies.flatMap((c) => c.questions).find((q) => q.key === k)!.label || name(k)));
    const shown =
      s.core.slice(0, 4).map(label).join('; ') +
      (s.core.length > 4 ? `; +${String(s.core.length - 4)}` : '');
    say(
      `| ${prefix}${String(i + 1)} | ${shown} | ${String(s.core.length)} | ${String(s.families.length)} | ${String(s.used)} | ${String(shapesOf(s))} | ${d.grade} | ${d.aspects.join(', ') || 'nothing'} | ${termRead(s).join(' ')} | ${numbers(s)} |`,
    );
  });
};
const totals = (what: string, sets: SetFound[]): void => {
  const grades = sets.map((s) => drift(s));
  const g = (x: string): number => grades.filter((d) => d.grade === x).length;
  say(
    `${what}: ${String(sets.length)} sets recur in 2 or more forms; ${String(sets.filter((s) => s.core.length >= 3).length)} of them have 3 or more questions; ${String(sets.filter((s) => s.families.length >= 10).length)} recur in 10 forms or more; ${String(sets.filter((s) => s.used >= 2).length)} are in 2 or more forms in use.`,
  );
  say(
    `  copies: ${String(g('identical'))} identical, ${String(g('wording'))} differ in wording, order or drawing only, ${String(g('recorded'))} differ in what is recorded or asked.`,
  );
  const a = [...aspects.map((x) => x[0]), 'which questions', 'order'];
  const hard = grades.filter(
    (d) => d.aspects.includes('answers offered') || d.aspects.includes('required'),
  ).length;
  say(`  sets whose copies offer different answers or differ on required: ${String(hard)}.`);
  say(
    `  sets differing in: ${a.map((x) => `${x} ${String(grades.filter((d) => d.aspects.includes(x)).length)}`).join(', ')}.`,
  );
};

// How much of the forms is asked again: each family's chosen version, question by question.
const chosen = new Map<string, string>();
for (const f of [...files].sort(newer)) if (!chosen.has(familyOf(f))) chosen.set(familyOf(f), f);
const share = (sets: SetFound[], only: (f: string) => boolean): string => {
  const total = new Set<string>();
  const again = new Set<string>();
  for (const f of chosen.values())
    if (only(f)) for (const q of asked.get(f) ?? []) total.add(`${f}#${String(q.position)}`);
  for (const s of sets)
    for (const c of s.copies)
      if (only(c.file))
        for (const q of c.questions)
          if (s.core.includes(q.key)) again.add(`${c.file}#${String(q.position)}`);
  return `${String(again.size)} of ${String(total.size)} questions (${String(Math.round((100 * again.size) / total.size))}%)`;
};

const versioned = new Map<string, string[]>();
for (const f of files) versioned.set(familyOf(f), [...(versioned.get(familyOf(f)) ?? []), f]);
const many = [...versioned].filter(([, fs]) => fs.length > 1);

const detail = process.argv.indexOf('--detail');
if (detail > 0) {
  const s = loose[Number(process.argv[detail + 1]) - 1]!;
  say(`Forms: ${s.copies.map((c) => `${c.file} [${c.where}]`).join('; ')}`);
  say(
    `Concepts: ${s.core.map((k) => `${name(k)} (${String(dictionary[k]?.exportConceptId ?? k)})`).join('; ')}`,
  );
  for (const d of drift(s).differences) say(`- ${d.example}`);
} else {
  say(
    `Files read: ${String(files.length)} (left out: ${TEST_ONLY.join(', ')}). Forms once versions are folded together: ${String(versioned.size)}. Forms in use: ${String(inUse.size)}.`,
  );
  say(
    `Forms present in more than one version: ${String(many.length)}: ${many.map(([f, fs]) => `${f} (${String(fs.length)})`).join('; ')}.`,
  );
  say(`Obs questions with no usable concept, left out: ${String(unnamed)}.`);
  for (const s of subForms)
    say(
      `Names sub-forms: ${s.file}: ${s.names.join(', ')}; pages or questions that refer into them: ${String(s.referencing)}.`,
    );
  say();
  totals('Strict (exactly the same concepts)', strict);
  totals('Loose (half or more of the combined concepts shared)', loose);
  say(
    `Asked again, all forms: strict ${share(strict, () => true)}; loose ${share(loose, () => true)}.`,
  );
  say(
    `Asked again, forms in use: strict ${share(strict, (f) => inUse.has(f))}; loose ${share(loose, (f) => inUse.has(f))}.`,
  );
  say();

  // Single questions, for the design's own prediction about the return date.
  const single = new Map<string, Map<string, Question>>();
  for (const f of chosen.values())
    for (const q of asked.get(f) ?? []) {
      const m = single.get(q.key) ?? new Map<string, Question>();
      if (!m.has(f)) m.set(f, q);
      single.set(q.key, m);
    }
  say(
    'Single questions asked in the most forms; a shape is one combination of the things compared:',
  );
  say(
    '| Question | Forms | In use | Shapes | Shapes of what is recorded | Labels | Required / not |',
  );
  say('|---|--:|--:|--:|--:|--:|---|');
  for (const [k, m] of [...single]
    .sort((a, b) => b[1].size - a[1].size)
    .filter(([k], i) => i < 12 || dictionary[k]?.exportConceptId === 5096)) {
    const qs = [...m.values()];
    const shapes = (w: string[]): number =>
      new Set(
        qs.map((q) =>
          aspects
            .filter((a) => w.includes(a[1]))
            .map((a) => a[2](q))
            .join('~'),
        ),
      ).size;
    const req = qs.filter((q) => q.required).length;
    say(
      `| ${cell(name(k))} | ${String(m.size)} | ${String([...m.keys()].filter((f) => inUse.has(f)).length)} | ${String(shapes(['recorded', 'wording']))} | ${String(shapes(['recorded']))} | ${String(new Set(qs.map((q) => plain(q.label))).size)} | ${String(req)} / ${String(qs.length - req)} |`,
    );
  }
  const rd = Object.keys(dictionary).find((k) => dictionary[k]!.exportConceptId === 5096);
  say(
    `Return date, files naming it, every version counted: ${String(files.filter((f) => readFileSync(path.join(root, 'forms/files', f), 'utf8').includes(rd ?? '-')).length)}.`,
  );
  say();
  say('Loose sets:');
  table(loose, 'L');
  say();
  say('Three most telling differences, loose sets 1 to 20:');
  loose.slice(0, 20).forEach((s, i) => {
    say(`L${String(i + 1)} (${s.families.map((f) => short(f)).join(', ')})`);
    for (const t of telling(drift(s))) say(`  - ${t}`);
  });
  if (process.argv.includes('--strict')) {
    say();
    say('Strict sets:');
    table(strict, 'S');
  }
  say();
  say('Form numbers (a star marks a form with a version in use):');
  order.forEach((f, i) =>
    say(`${String(i + 1)}. ${f}${versioned.get(f)!.some((v) => inUse.has(v)) ? ' *' : ''}`),
  );
}
