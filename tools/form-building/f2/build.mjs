#!/usr/bin/env node
// Step F2, the build half: writes the rebuilt schema and its build record from one table, so
// the two cannot disagree. Reads the owner's sheet 2 (labels and guidance, word for word) and
// the dictionary kept in this repository (names and mappings for the record). It reads no form
// file. Run from anywhere: node tools/form-building/f2/build.mjs
// The table below (which concept for which row, and why) is the sitting's judgement, written
// by hand; the program only lays it out.
import fs from 'node:fs';
const root = new URL('../../../', import.meta.url).pathname;
// The owner's sheet 2, read as CSV (the only source of labels and guidance).
const csv = fs.readFileSync(
  root + 'docs/form-building/f1/enhanced-adherence-owner-document/sheet-2-the-questions.csv',
  'utf8',
);
function parse(text) {
  const rows = [];
  let row = [],
    cell = '',
    q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
const sheet = parse(csv)
  .slice(1)
  .filter((r) => r.length > 3)
  .map((r) => ({ row: +r[0], section: r[1], label: r[2], kind: r[3], guidance: r[9] }));
const dict = JSON.parse(
  fs.readFileSync(root + 'engine/harness/forms-dictionary/ampath-dictionary.json', 'utf8'),
).concepts;
const VL = 'abb4c3f3-2a2f-4736-96e0-5b9cf63cd6b2';
const SAME_AS = 'the same record as the first: the same search, the same result';
// row -> [id, concept or null, why, turned down, decided_by]
const Q = {
  4: [
    's1CognitiveBarriers',
    '28026dea-3b8d-4d70-9d16-cf40a7f0692c',
    'The site already records an assessment of cognitive barriers as free words; same meaning by its name, same kind of answer. The psychosocial counselling form records under it too.',
    [],
    'the agent: same meaning and kind',
  ],
  5: [
    's1BehavioralBarriers',
    'ed60ef1e-663e-4034-91ff-8d2e601e0fdc',
    'The site already records an assessment of behavioural barriers as free words; same meaning by its name, same kind of answer.',
    [],
    'the agent: same meaning and kind',
  ],
  6: [
    's1EmotionalBarriers',
    '276f872a-34b4-4bf0-b57c-3d912c4720a4',
    'The site already records an assessment of emotional barriers as free words; same meaning by its name, same kind of answer.',
    [],
    'the agent: same meaning and kind',
  ],
  7: [
    's1SocioEconomicBarriers',
    '5c941db9-4a23-411d-8517-f60e8b7e459d',
    'The site already records an assessment of socio-economic barriers as free words; same meaning by its name, same kind of answer.',
    [],
    'the agent: same meaning and kind',
  ],
  8: [
    's1Referrals',
    'a89c2344-1350-11df-a1f1-0026b9348838',
    "The site's question for referrals made at a visit, a list; CIEL's 1272 by the export's own mapping. The document asks for a list to tick. Four of the seven choices are among its answers with the same meaning; three fit only nearly (see each choice).",
    [
      [
        'REFERRALS ORDERED, FREETEXT (947f71b4-87fd-4b52-a585-e45196811020)',
        'Free words; the document says a list to tick, not free words.',
      ],
      [
        'REASONS FOR REFERRAL (a8a47396-1350-11df-a1f1-0026b9348838)',
        'Why a patient was referred, not where to.',
      ],
    ],
    'the agent for the question; question 2 of the reading back for three choices',
  ],
  9: [
    's1AdherencePlan',
    'b951337b-21c0-4b6f-81a4-24f10e9c5819',
    "The site has a concept for the adherence plan of session 1 alone, free words. The document says each session's plan is a different answer.",
    [
      [
        'CIEL 166487, Treatment adherence plan (Text)',
        "The site has its own, one for each session; CIEL's one concept could not keep three sessions' plans apart in one visit.",
      ],
    ],
    'the agent: same meaning and kind',
  ],
  11: [
    's2PlanReview',
    'b6741855-f9e0-456c-ac50-e864638cccd1',
    "The site's concept for session 2's review of the adherence plan, free words.",
    [],
    'the agent: same meaning and kind',
  ],
  12: [
    's2NewBarriers',
    'e3162a57-0ad3-4d9d-9aca-dfbf74762075',
    'The site\'s concept is named for session 2\'s emerging issues, free words. "New barriers" and "emerging issues" are read as one meaning: what has come up since the first session. The name is the only evidence; the kept dictionary holds no description.',
    [],
    'the agent: same meaning and kind, judged on the name alone',
  ],
  13: [
    's2ReferralFollowUp',
    'f0949b84-f742-4364-a5fc-ecdd9d3c0a07',
    "The site's concept for session 2's follow-up of referrals, free words; the guidance says to follow up referrals made before.",
    [
      [
        'REFERRALS ORDERED (a89c2344-1350-11df-a1f1-0026b9348838)',
        'A list, and row 8 already uses it: two questions of one form would share a concept.',
      ],
    ],
    'the agent: same meaning and kind',
  ],
  14: [
    's2AdherencePlan',
    '984b1200-c5ec-41f9-8e76-1d894312eb41',
    "The site's concept for the adherence plan of session 2 alone, free words.",
    [],
    'the agent: same meaning and kind',
  ],
  16: [
    's3PlanReview',
    'a486c342-fa15-4965-bbad-ff5c312deeae',
    "The site's concept for session 3's review of the adherence plan, free words.",
    [],
    'the agent: same meaning and kind',
  ],
  17: [
    's3NewBarriers',
    '2ea6f19b-ba12-4d98-8b96-0b3977093899',
    'The site\'s concept is named for session 3\'s emerging issues, free words; read as the same meaning as "new barriers", as at row 12.',
    [],
    'the agent: same meaning and kind, judged on the name alone',
  ],
  18: [
    's3ReferralFollowUp',
    'e7517430-55a4-4673-9d17-736fc1445aaa',
    "The site's concept for session 3's follow-up of referrals, free words.",
    [],
    'the agent: same meaning and kind',
  ],
  19: [
    's3AdherencePlan',
    'cb7eaa9d-a3b1-4f68-8d29-fd2be936be33',
    "The site's concept for the adherence plan of session 3 alone, free words.",
    [],
    'the agent: same meaning and kind',
  ],
  20: [
    's3RepeatViralLoad',
    '08d99781-41c2-42a1-b8bc-d50b3c84e5d5',
    "The site's concept is named for the viral load test within the enhanced adherence sessions, and holds free words, as the document says this question does although it reads as yes or no.",
    [
      [
        'VIRAL LOAD TEST JUSTIFICATION (0a98f01f-57f1-44b7-aacf-e1121650a967)',
        'A list of reasons for a test, not the plan agreed with the patient.',
      ],
    ],
    'the agent: same kind; the meaning judged on the name alone',
  ],
  22: [
    's4ViralLoadResults',
    VL,
    "The site's concept is named for the viral load result within the enhanced adherence sessions, free words: what was discussed about the result.",
    [
      [
        'HIV VIRAL LOAD, QUANTITATIVE (a8982474-1350-11df-a1f1-0026b9348838)',
        'A number, the result itself; the document asks for what was discussed, in words.',
      ],
    ],
    'the agent: same meaning and kind',
  ],
  24: [
    'assessmentNotes',
    '23f710cc-7f9c-4255-9b6b-c3e240215dba',
    'The free-words note that the adult return form and the multidisciplinary team form record on their own assessment pages. The site\'s name says plan; the export maps it to CIEL\'s 159395, clinical impression comment, and to 163104, treatment plan. Broader than "the assessment": it holds plan and assessment both.',
    [
      [
        'CLINICAL COMMENTS, GENERAL (5e4dc798-2cce-4a1a-97e9-bcf22d64b07c)',
        'Any comment at all; broader still, and the counselling form uses it for the plan.',
      ],
      [
        'OVERALL RISK ASSESSMENT, FREETEXT (bf48af84-e16a-4757-81da-582511e88b35)',
        "The counselling form's assessment box uses it, but its name says an assessment of risk, which this form does not ask for.",
      ],
    ],
    'question 3 of the reading back, assumed, not answered',
  ],
};
const DATES = {
  10: ['s1Date', 'one', 1],
  15: ['s2Date', 'two', 2],
  21: ['s3Date', 'three', 3],
  23: ['s4Date', 'four', 4],
};
// The seven choices of row 8: [label, concept, match, why, turned down]
const CHOICES = [
  [
    'Social work',
    'a89e2d1a-1350-11df-a1f1-0026b9348838',
    'same',
    'An answer of the referrals question with this name.',
    [],
  ],
  [
    'Nutrition',
    'a8a8afd8-1350-11df-a1f1-0026b9348838',
    'same',
    "An answer of the referrals question; CIEL's 5484, nutritional counselling or support.",
    [
      [
        'NUTRITION PROGRAM (385aa16d-3af8-4fc8-b490-f861bc1da684)',
        'A programme a patient is enrolled in, not a referral; not among the answers.',
      ],
    ],
  ],
  [
    'Support group',
    'a8a8b190-1350-11df-a1f1-0026b9348838',
    'broader',
    "No answer of the referrals question is a support group. The nearest is social support services (CIEL's 5486, community-based social support services), which is broader.",
    [
      [
        'PSYCHOSOCIAL SUPPORT (a89e2df6-1350-11df-a1f1-0026b9348838)',
        'Also broader, and nearer to counselling than to a group.',
      ],
      [
        'CIEL 170188, Peer support group',
        "The meaning fits best, but it is not among the answers of the site's question: adding it is the keeper's change to the dictionary.",
      ],
    ],
  ],
  [
    'Psychological counseling',
    'a8a8b42e-1350-11df-a1f1-0026b9348838',
    'broader',
    "No answer has this name. Mental health services (CIEL's 5489) is the nearest and broader. The 2020 export types this concept as a number, which is odd for an answer; it is used as an answer all the same.",
    [
      ['COUNSELING (a89e2efa-1350-11df-a1f1-0026b9348838)', 'Broader still: any counselling.'],
      [
        'PSYCHOSOCIAL SUPPORT (a89e2df6-1350-11df-a1f1-0026b9348838)',
        'Support, not counselling by a psychologist; a fair second choice.',
      ],
    ],
  ],
  [
    'Medical clinics',
    '9e5ddce7-ba78-47ef-a72f-007f5aa819b2',
    'narrower',
    'No answer has this name. Specialty clinics is the nearest; whether "medical clinics" means the hospital\'s specialist clinics is the owner\'s to say.',
    [
      [
        'REFERRED TO CLINIC (79928a07-ab17-45c2-93ba-f3c106b257b6)',
        'Any clinic; reads as a fact about the patient, not a place.',
      ],
      ['CLINICIAN (a89d1c68-1350-11df-a1f1-0026b9348838)', 'A person, not a clinic.'],
    ],
  ],
  [
    'LACE',
    '355b199f-c9c7-4e91-831f-2be17d2c67bd',
    'same',
    'The document spells LACE out as the legal aid service; legal office is the answer of the referrals question with that meaning.',
    [
      [
        'CIEL 170101, Legal support',
        "Not among the answers of the site's question, and the site has its own.",
      ],
    ],
  ],
  [
    'Other',
    'a8aaf3e2-1350-11df-a1f1-0026b9348838',
    'same',
    'The site\'s long-standing concept for "other", CIEL\'s 5622. No new one is ever made for it.',
    [],
  ],
];
const info = (id) => {
  const c = dict[id];
  if (!c) throw new Error('not in the dictionary: ' + id);
  return c;
};
const ciel = (id) => {
  const m = (info(id).mappings || [])
    .filter((x) => /CIEL:/.test(x))
    .map((x) => x.replace('MCL/', ''));
  return m.length ? m.join(', ') : 'none in the 2020 export';
};
const prev = (c) => `HD.getObject('prevEnc').getValue('${c}')`;
function question(r) {
  if (r.row === 1)
    return {
      label: r.label,
      type: 'encounterDatetime',
      required: 'true',
      default: '',
      id: 'encDate',
      questionOptions: { rendering: 'date' },
      validators: [{ type: 'date' }],
    };
  if (r.row === 2)
    return {
      type: 'encounterProvider',
      label: r.label,
      id: 'provider',
      required: 'true',
      default: '',
      questionOptions: { rendering: 'ui-select-extended' },
    };
  if (r.row === 3)
    return {
      type: 'encounterLocation',
      label: r.label,
      id: 'location',
      required: 'true',
      questionOptions: { rendering: 'ui-select-extended' },
    };
  if (DATES[r.row])
    return {
      label: r.label,
      type: 'obs',
      id: DATES[r.row][0],
      questionOptions: { rendering: 'date' },
      validators: [
        { type: 'date' },
        {
          type: 'js_expression',
          failsWhenExpression: "(new moment(myValue)).isAfter((new moment(encDate)), 'day')",
          message: 'Session date should not be greater than the encounter date.',
        },
      ],
    };
  const [id, concept] = Q[r.row];
  const q = { label: r.label, type: 'obs', id };
  if (r.row !== 24)
    q.historicalExpression = `_.isEmpty(${prev(concept)}) ? undefined : ${prev(concept)}`;
  if (r.row !== 24 && r.row !== 22) {
    q.historicalPrepopulate = 'true';
    q.historicalPrepopulateCondition = `!_.isEmpty(${prev(concept)}) && _.isEmpty(${prev(VL)})`;
  }
  if (r.guidance) q.questionInfo = r.guidance;
  q.questionOptions = { concept, rendering: r.row === 8 ? 'multiCheckbox' : 'textarea' };
  if (r.row === 8) q.questionOptions.answers = CHOICES.map(([label, c]) => ({ concept: c, label }));
  else {
    q.questionOptions.rows = '10';
    if (r.guidance) q.questionOptions.placeholder = r.guidance;
  }
  return q;
}
const pages = [];
for (const r of sheet) {
  const m = /^Page "([^"]+)", section "(.+)"$/.exec(r.section);
  if (!m) throw new Error('section: ' + r.section);
  let page = pages.find((p) => p.label === m[1]);
  if (!page) pages.push((page = { label: m[1], sections: [] }));
  let sec = page.sections.find((s) => s.label === m[2]);
  if (!sec) page.sections.push((sec = { label: m[2], isExpanded: 'true', questions: [] }));
  sec.questions.push(question(r));
}
const form = {
  name: "POC Enhanced Adherence Encounter Form v1.1 (rebuilt at F2 from the owner's document)",
  description:
    'An experiment: rebuilt from a document without sight of the published form. Not for use.',
  version: '1.1',
  published: false,
  uuid: '',
  retired: false,
  encounter: '',
  encounterType: '',
  processor: 'EncounterFormProcessor',
  pages,
};
fs.writeFileSync(
  root + 'docs/form-building/f2/rebuilt/enhanced-adherence-rebuilt.json',
  JSON.stringify(form, null, 2) + '\n',
);

// The build record.
const y = (s) => "'" + String(s).replace(/'/g, "''") + "'";
let out = `# The build record of enhanced-adherence-rebuilt.json. One entry for each question, and under row 8
# one for each choice. Made by the same script as the schema, from one table, so the two agree.
# Every concept was searched for in the copy of the dictionary kept here (the 2020 export) and,
# where that had none or to note the match, in CIEL on Open Concept Lab on 27 Dec 2026.
# "confirmed_against" is the 2020 export throughout: every match is to confirm on the site's own
# dictionary before publishing. The kept dictionary holds names, kinds of answer, answers and
# mappings, and no descriptions: "meaning" was judged on the name and the mappings.
form: enhanced-adherence-rebuilt.json
questions:
`;
const turned = (list, pad) =>
  list.length
    ? `${pad}turned_down:\n` +
      list.map(([c, w]) => `${pad}  - concept: ${y(c)}\n${pad}    why: ${y(w)}\n`).join('')
    : `${pad}turned_down: []\n`;
for (const r of sheet) {
  if (r.row <= 3) {
    const t = ['encounterDatetime', 'encounterProvider', 'encounterLocation'][r.row - 1];
    const id = ['encDate', 'provider', 'location'][r.row - 1];
    out += `  - question: ${id}\n    document_row: ${r.row}\n    concept: none\n    source: 'not a concept: a detail of the visit itself (${t})'\n    ciel: 'does not apply'\n    match: same\n    kind_of_answer: ${y(r.kind)}\n    why: 'Every visit has a date, a provider and a place; the schema keeps them on the visit, not as answers. Drawn as the psychosocial counselling form draws them.'\n    turned_down: []\n    looked_in: []\n    confirmed_against: 'does not apply'\n    decided_by: 'the agent: how a question is drawn'\n    blind: yes\n`;
    continue;
  }
  if (DATES[r.row]) {
    const [id, word] = DATES[r.row];
    out += `  - question: ${id}\n    document_row: ${r.row}\n    concept: none\n    source: new\n    ciel: 'none found'\n    match: new\n    kind_of_answer: date\n    why: 'No concept for the date of enhanced adherence session ${word} in the 2020 export or in CIEL. A new concept is drafted (concept-drafts.md). The schema holds no concept for this question, so its answer could not be saved and the form could not be published as it stands.'\n    turned_down:\n      - concept: 'DATE AND TIME RECORDED (52ff51ce-3a95-4e32-b389-966c2a6b2a77)'\n        why: 'One concept for four dates in one visit: they could not be told apart, and four questions would share a concept.'\n      - concept: 'PROCEDURE DATE (eb22f892-21fe-4c2a-8047-f016fd2162c1), EVENT DATE (bb85532e-8f7e-476f-81d7-5580e0385852)'\n        why: 'The same, and neither means a counselling session.'\n      - concept: 'Other dictionaries on Open Concept Lab: one implementer has "EAC 1 date", "EAC 2 date", "EAC 3 date"; another has dates of the first, second and third enhanced adherence counselling'\n        why: 'Neither is CIEL or a national dictionary of Kenya, neither has a fourth session, and bringing one in is the owner''s and the keeper''s choice (question 1).'\n    looked_in: ['site (2020 export)', 'CIEL (27 Dec 2026)', 'all of Open Concept Lab by name (27 Dec 2026)']\n    confirmed_against: 'the 2020 export, where none was found; the keeper must search the site''s own dictionary before any draft is used'\n    decided_by: 'question 1 of the reading back, assumed, not answered'\n    assumed: 'That a new concept is wanted. Not built: the fill from the previous visit, which needs the concept.'\n    blind: 'no: the kept dictionary file lists, as stand-ins with no source, an entry whose name is this question''s label. That shows AMPATH''s form names a concept here that no public dictionary holds. Its identifier was seen and is not used.'\n`;
    continue;
  }
  const [id, concept, why, td, by] = Q[r.row];
  const c = info(concept);
  const match = r.row === 24 ? 'broader' : 'same';
  out += `  - question: ${id}\n    document_row: ${r.row}\n    concept: ${y(concept)}\n    name: ${y(c.names.fullySpecified)}\n    source: site\n    ciel: ${y(ciel(concept))}\n    match: ${match}\n    kind_of_answer: ${y(r.row === 8 ? 'several choices from a list (the concept is Coded)' : 'free words (the concept is Text)')}\n    why: ${y(why)}\n${turned(td, '    ')}    looked_in: ['site (2020 export)', 'CIEL (27 Dec 2026)']\n    confirmed_against: 'the 2020 export; to confirm on the site''s own dictionary'\n    decided_by: ${y(by)}\n`;
  if (r.row !== 24 && r.row !== 22)
    out += `    assumed: 'The fill from the previous visit is built without its third condition (written less than 180 days ago): question 4.'\n`;
  out += `    blind: 'yes, with the caution in the README: the kept dictionary holds only concepts AMPATH''s forms name'\n`;
  if (r.row === 8) {
    out += `    choices:\n`;
    for (const [label, cc, m, w, t] of CHOICES) {
      const a = info(cc);
      out += `      - choice: ${y(label)}\n        concept: ${y(cc)}\n        name: ${y(a.names.fullySpecified.trim())}\n        source: site\n        ciel: ${y(ciel(cc))}\n        match: ${m}\n        among_the_concepts_answers: yes\n        why: ${y(w)}\n${turned(t, '        ')}        decided_by: ${y(m === 'same' ? 'the agent' : 'question 2 of the reading back, assumed, not answered')}\n`;
    }
  }
}
fs.writeFileSync(root + 'docs/form-building/f2/rebuilt/build-record.yaml', out);
console.log('questions', sheet.length);
