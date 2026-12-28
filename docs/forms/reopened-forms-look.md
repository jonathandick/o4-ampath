# The five reopened forms: why the count fails them, and a look in the browser

28 December 2026, on main at `c19874e`. ANC initial v1.0, ANC return v1.0, PNC initial v1.0, PNC
return v1.1 and paediatric return v2.1. Made-up patients only, on the engine's Docker backend,
reset just before. No check, list, form file or product code was changed.

**In short:** all five open, save and come back as entered. Four of them (ANC and PNC) lose the whole
save if either of two questions is answered; that is a fault of the form files. The fifth is fit, and
is already on the site's list.

**What was looked at is the engine in `engine/`**, on its test site. The site takes its engine from
the pinned foundation, and that one was **not** tried.

## 1. Why the count exits 1

`npm run check:forms-count`: exit 1 where `engine/README.md` expects 2. It filled, saved and read
back 42 of the 62 forms in use that open (of 72 in use). Five tests of 84 fail, the five above, each
for a form that fails and is not on `e2e/forms-count/failing.json`.

**What the five share: the list was not put back.** All five were on `failing.json` until `8d73d75`
(27 December) took them off as forms that no longer opened, a group inside a group being held then.
They open again now. Four of them had the same cause on the list as they show today. PNC initial v1.0
was listed for another (`TB Treatment plan:` held at save as required) and now gets as far as the
server, which refuses it as it does the other three.

Under that there is a cause in each form:

| Form                   | The count says    | Where the cause is                                 |
| ---------------------- | ----------------- | -------------------------------------------------- |
| ANC initial v1.0       | `refusedByServer` | The form, two questions                            |
| ANC return v1.0        | `refusedByServer` | The form, the same two                             |
| PNC initial v1.0       | `refusedByServer` | The form, the same two                             |
| PNC return v1.1        | `refusedByServer` | The form, the same two                             |
| Paediatric return v2.1 | `noAnswerTaken`   | The count's own rule of filling; the form is sound |

### The two questions of ANC and PNC

- **`Urine microscopy:`** (id `urineMiscroscopy`): `rendering: "text"` on concept
  `a890a7e4-1350-11df-a1f1-0026b9348838`, which is Coded (`ampath-2020-export`). The server refuses
  text for it.
- **`Hepatitis B prophylaxis:`** (id `hpvProphy`): a list of two drugs saved to question concept
  `0a91f50f-b4a8-49db-9707-9dc9f29aa421`. That concept is of datatype N/A, so takes no answer, and
  is named "FOURTH POLYMERASE CHAIN REACTION". The question names the wrong concept. Shown only when
  `Hepatitis B:` is positive.

The form checker says both, given the dictionary
(`npm run forms:check -- <file> --dictionary harness/forms-dictionary/ampath-dictionary.json`). Both
are read against the test dictionary, not against AMPATH's server of today; the second concept's
definition there is from a content package, not from the 2020 export.

The engine sends what the form asks for. It does not compare a question's drawing with its concept
before offering it.

### Paediatric return v2.1

The count answers in one pass, tries at most a question's first three answers
(`e2e/forms-count/support/answer.ts`) and never goes back to one. What happened, traced with a
throwaway copy of the suite:

1. It takes the first of everything: on TB prophylaxis **Yes**, on TB treatment **Yes**, prophylaxis
   plan **Not on**, treatment plan **Not on TB treatment**.
2. The form's rules refuse those together. It moves treatment to **No**, the prophylaxis plan to
   **Continue**, the treatment plan to **Continue regimen**.
3. With treatment now **No**, only None or Start is taken, and Continue on prophylaxis refuses Start.
   Its third try is refused, and **Not on TB treatment**, valid by now, was spent at step 1.

A person can answer it: No, No, Not on, Not on TB treatment saved in the browser (below). Adult
return v2.1 and youth return v2.2 are on the list with the same words.

## 2. The look in the browser

`scripts/reopened-forms-look.mjs` (with `scripts/reopened-forms-look-site.mjs`, which puts the five
on the test site for the length of the look and takes them off again; its opening lines say how to
run it). Chromium at scale 1, a woman of 27 to 31 for each ANC and PNC form and a boy of 7 for the
paediatric one.

For each form: opened from the chart; every question that takes an answer filled, the upload
questions and a row in every repeating group among them, and a second row in the first; saved;
opened again with "Edit this encounter"; every question's boxes, and an answer's own date, compared
by address; two answers changed (one number, and the provider); saved; opened and compared again.

| Form                   | Opened | Saved                           | Came back different | After two changes | Observations |
| ---------------------- | ------ | ------------------------------- | ------------------- | ----------------- | ------------ |
| ANC initial v1.0       | yes    | refused, then saved without two | nothing             | nothing           | 240          |
| ANC return v1.0        | yes    | refused, then saved without two | nothing             | nothing           | 228          |
| PNC initial v1.0       | yes    | refused, then saved without two | nothing             | nothing           | 231          |
| PNC return v1.1        | yes    | refused, then saved without two | nothing             | nothing           | 206          |
| Paediatric return v2.1 | yes    | saved                           | nothing             | nothing           | 146          |

Groups and repeating rows came back with their answers. The test orders are not boxes, so were not
compared on the screen: the server holds 16 on each encounter, 16 different ones (the script ordered
everything offered).

### Messages

- **On opening and on reopening:** none, and no script error on the page.
- **ANC and PNC, with the two questions answered:** "Not saved. Nothing was recorded. The server
  refused “Hepatitis B prophylaxis:” and “Urine microscopy:”. Your answers are still here.", and
  "The server does not take an answer here. Tell your administrator." With both cleared, saved.
- **Before that, on all five:** "Not saved yet: … answers need attention", from the forms' own
  rules (a plan that does not fit the history). The script had picked answers that contradict each
  other; choosing again cleared them.
- **After a good save and a change:** the usual notice, naming what changed.

### Questions shown or missing

Judged by the script working out each file's `hide` rules itself from what the boxes held, not by
asking the engine. A group's own box was not judged, only the questions in it.

- **On opening:** none shown that should not be, none missing.
- **Filled and reopened:** none missing. Some are flagged as shown though the script's rules say
  hidden, and each is the script's limit, not a fault: `CD4`, viral load and (paediatric) the HIV
  test's questions follow from test orders, which the script cannot read; "Name of drug/product" and
  "Specify reaction:" follow from an answer in the same repeating row, which was Yes.
- **Not judged:** rules that ask for the visit type or for a name the script does not have: 2
  questions on ANC initial, 1 on ANC return, 12 on PNC initial, 2 on PNC return, 28 on paediatric
  return. One visit type was used.

### Each reading once

`GET /obs` for each patient, before and after the change: the same number both times, and no
question's observation held twice. `scripts/find-doubled-readings.mjs` on the five patients of the
last run: nothing found (1051 observations).

The same concept with the same value stands more than once only where the form has more than one
place for it: the parents of different groups and rows, which hold no value, and these pairs of
questions, which a report could not tell apart:

- ANC initial: urogenital findings, at `examGenitalia` and at a second question;
- PNC initial and return: general comments, at `gbvText` and `babyOtherProblem`;
- paediatric return: the calculated filtration rate, at the two questions both named `egfr`.

### Also seen

- **A question that asks for an image is a plain text box** (all five: GeneXpert; ANC return, PNC
  return and paediatric: drug sensitivity too). No picture can be attached; typed words are saved as
  the answer, the test concept holding text. Engine: `componentFor` in
  `packages/forms-ui/src/questions.ts` has no case for `file`, so it falls to the long text box.
- **`TB treatment defaulted year:` takes no year after 2018** (all four ANC and PNC): "must be at
  most 2018". It is the concept's own upper limit in the test dictionary.
- `engine/README.md` says that paediatric return v2.1 is not back on the site's list. It is on
  `forms/forms.json` (`d86da05`). Its "41 of 56" is now 42 of 62.

### Pictures

Not committed. They were kept in the scratch area of the session that looked, in its folder `final/`:
for each of `anc-initial`, `anc-return`,
`pnc-initial`, `pnc-return` and `paed-return`, `-1-opened.png`, `-2-first-save.png`,
`-3-second-save.png` (not for paediatric), `-4-reopened.png` and `-5-reopened-after-change.png`, and
what was read in `.json`. The folder goes with the session.

## Recommendation

| Form                   | For the site's list | Why                                                                                    |
| ---------------------- | ------------------- | -------------------------------------------------------------------------------------- |
| ANC initial v1.0       | **Not yet**         | Answering urine microscopy, an ordinary laboratory result, stops the whole form saving |
| ANC return v1.0        | **Not yet**         | The same                                                                               |
| PNC initial v1.0       | **Not yet**         | The same                                                                               |
| PNC return v1.1        | **Not yet**         | The same                                                                               |
| Paediatric return v2.1 | **Fit: keep it**    | Opens, saves, comes back and can be changed; the upload questions are text boxes       |

The four could be fit once the two questions are corrected (`forms/corrections.json`), which needs a
choice of concepts against AMPATH's own dictionary, and then a look on the site's own engine.
