# Indicator and data set definitions: how they are written today, and better ways

25 Dec 2026. A design sitting. Documents only: no program was written and nothing was built or
run. No patient's record was met; every patient spoken of here is invented. AMPATH's public
code was read from copies fetched by `git clone` and never run. No AMPATH server was contacted
and no settings file was opened.

This page is for the project owner to judge. Nothing in it is decided. It stands beside
`docs/design/reports-and-etl.md` and changes nothing there; where it proposes a change to that
page's plan, it says so and leaves the page alone.

**The question, in paraphrase.** The owner wants to see better ways of representing an indicator
definition and a data set definition. The ones AMPATH uses come from a design made many years
ago, which he believes is still in use, and they feel brittle to him.

**Words used.** An _indicator_ is the rule for one count ("currently on ART"). A _cell_ is one
number on the report (currently on ART, male, 25 and over). A _disaggregation_ is the splitting
of a count into cells, here by age band and sex. A _data set_ is the whole sheet: which
indicators, split how, for which month and which place. A _representation_ is the form in which
these are written down so that both a person and a machine can use them. The _flat table_ is the
wide table AMPATH's programs build, one row for each patient for each month, from which reports
are counted. "The original design" means the first way AMPATH's report server wrote indicators
and reports; nobody is named on this page.

## In short

- **What AMPATH has.** Three generations of the same idea lie side by side in the report server:
  a definition is a JSON file whose working parts are pieces of SQL kept as text, pointing at
  columns of a flat table. The original design (an indicator list and report files) is still
  loaded by the server's code. The newest MOH 731 files use the second generation's format (a
  "base" file and an "aggregate" file). Part 1 describes both exactly, on line 3.2.
- **Where it is brittle,** each point on a real fragment (part 2). The one I would put first:
  the definition says `hmrd.status = 'active'`, and the program that fills that column changed
  "active" from 90 days late to 30 days late between two versions, while writing the same word
  into the same column of a table with the same name. No definition file changed, and none could
  have noticed.
- **Most of the brittleness is in the representation, not in the pipeline under it** (the table
  at the end of part 2). The pipeline loses things (groups, the form a fact came from); the
  representation is what makes a wrong number undetectable.
- **Seven alternatives** are each shown writing line 3.2 and its fourteen cells (part 4). None
  is a full answer alone. The standard measure language is the most complete on paper and the
  dearest to adopt; the ministry's system defines the receiving end well and cannot hold
  AMPATH's rules; a metrics layer handles cells and totals well and says nothing about why a
  patient is counted.
- **Recommended** (part 5): a definition is **three things kept together, checked against each
  other by machine**. (1) The page a physician reads, with its invented patients: already here.
  (2) The rule, written once as a small typed function that answers for one patient and one
  month and returns the answer, the cell, the reason and the facts it read. (3) The data set
  written as plain data: lines, dimensions written once, the ministry's cell codes, and the sums
  that must hold. No new language is invented. It gives up being a standard, and it gives up
  letting a non-programmer write a rule.
- **Both tracks are served.** The replica goes on running AMPATH's files untouched. The new data
  set file carries, for every cell, AMPATH's own name for it, so the two are compared cell by
  cell and patient by patient. For the cells (not the rule) AMPATH's text can also be generated
  from the new file and compared with AMPATH's own, line by line.
- **The experiment** (part 6): ten changes of the kinds that really happen are planted, by a
  sitting that builds nothing, into both representations for lines 3.1 and 3.2. Predicted:
  AMPATH's representation, given the same invented patients as a test, notices 4 of 10; the
  recommended one notices 9 of 10. If the gap is under 3, the recommendation is merely different
  and is dropped. It joins the plan as a new step between steps 6 and 7.
- **Three questions for the owner** are in part 7.

## 1. How a report is represented today

### As read

Read from copies fetched 25 Dec 2026: `AMPATH/etl-rest-server` at commit `0321a07`,
`AMPATH/etl` at `f2c02d9`, and the two small libraries the report server uses to turn a
definition into SQL, `AMPATH/ampath-json2sql` at `775f70b` (last changed January 2019) and
`AMPATH/ampath-json-query-gen` at `1e931cf` (May 2018). Tags in square brackets give the file
and line, as on the definition pages: **[R …]** is under `service/moh-731/ver-2023/` in the
report server; other paths are written out.

There are three generations. All three are in the repository at this commit.

**Generation one: the original design.** In the folder `reports/`, read by `etl-factory.js`.

- **An indicator** is an entry in one long list (`reports/indicators.json`, 232 entries). It has
  a name, a label, a description in words, and an _expression_: a condition in SQL, as text,
  over the columns of a table that the indicator itself does not name.

  ```json
  {
    "name": "on_art_total",
    "label": "on art total",
    "description": "A patient is on ART if they are in care and was prescribed ART at their last clinical encounter.",
    "expression": "encounter_datetime >= arv_start_date"
  }
  ```

- **A report** (for example `reports/moh-731-legacy/moh-731-indicator-report.json`) names a
  table and gives it a short alias, lists joins (each with its join condition as SQL text),
  parameters, filters (SQL text with a `?`), how to group, and a list of the indicators it
  wants. Each wanted indicator carries the SQL that turns the condition into a count, with the
  word `$expression` where the condition goes:

  ```json
  {
    "label": "on_art_males_lt_one",
    "expression": "on_art_males_lt_one",
    "sql": "count(distinct if($expression,t1.person_id,null))",
    "disaggregation": { "indicator": "on_art_total", "filters": ["male", "age_below_1"] }
  }
  ```

- **A disaggregation** is a named piece of SQL in a third file
  (`service/indicator-processor/disaggregation-filters.json`), for example
  `"male": { "expression": "gender='M'" }`. A cell is made by gluing the indicator's condition
  and the named filters together with the word `and`.
- **It becomes SQL by replacing text.** `$expression` is replaced by the condition; `@endDate`
  inside a condition is replaced by the date in quote marks
  [`service/indicator-processor/indicator-processor.service.js`].
- **The patient list** for a count is made by taking the same condition text and putting it in
  the `where` part of a query over the report's table; several indicators are joined with `or`
  [`etl-factory.js` 192–206].
- **A data set** is not a thing of its own. A report file is at once the table, the joins, the
  period, the grouping and the list of counts.

**Generation two: a base and an aggregate.** In `app/reporting-framework/json-reports/` (258
entries at its top, 795 definition files in all under it and `service/`). This is the format the
newest MOH 731 files use.

- **A base file** describes one query that gives one row for each patient (or visit): its
  _sources_ (tables, each with an alias and a join condition as SQL text), its _columns_ (either
  a plain column, or a "derived column" whose expression is SQL text), its _filters_ (SQL text,
  some with a `?` and the name of the parameter that fills it), and an order.
- **An aggregate file** names the base it "uses", treats it as a table, and has one column for
  each cell, each a sum over a column of the base.
- **A summary file** lists the aggregates that make up a report, and a fourth file gives each
  section its cells with a label and, in the older sets, the ministry's code for the cell:

  ```json
  { "label": "In Pre ART - 15yrs and older", "ref": "HV03-014", "indicator": "pre_art_total_15_and_older" }
  ```

  [`service/moh-731/moh-731-2017.json` 76–79]

- **It becomes SQL in a library of 316 lines** (`ampath-json2sql`, `src/sql-generators.js`). It
  walks the file and builds one `SELECT`: sources become `FROM` and `JOIN`, a source that is
  another definition becomes a query inside the query, filters become `WHERE`, columns become
  the selected fields. A `?` is bound to its parameter properly. A name in curly brackets, such
  as `{endDate}`, is replaced in the text.
- **A definition is found by its name in one long program.** `base-mysql.report.js` (4,086
  lines) brings in the definition files at its top and has one branch for each report name (410
  branches) saying which files go together.
- **The patient list for a cell** is made by a second library (`ampath-json-query-gen`, 244
  lines). The cell's name is added to the request as a parameter with the value 1. The library
  takes the base file, finds the column of that name, and adds a filter that the column's own
  expression equals 1; then it joins a "template" file that adds the columns a list should show
  [`src/base-patientlist-gen.js`, `getSimpleExpressionColumnFilterObject`].

**Generation three** is generation two's format in a newer folder, `service/moh-731/ver-2023/`,
with its own program beside it. This is the set the definition pages follow.

### Line 3.2, Currently on ART, from the report down to the form

Four layers, each naming the next only by a name in a piece of text.

**1. The aggregate** [R art/currently-on-art-aggregate.json]. Fourteen columns of this shape,
one for each cell:

```json
{
  "type": "derived_column",
  "alias": "on_art_25_above_male",
  "expressionType": "simple_expression",
  "expressionOptions": { "expression": "COALESCE(SUM(art.on_art_25_above_male), 0)" }
}
```

and, at its foot, how a patient list is to be got from it:

```json
"patientListGenerator": {
  "useTemplate": "moh731V2023ArtPatientListTemplate",
  "generatingDirectives": { "joinDirectives": {
    "joinType": "INNER", "joinCondition": "<<base_column>> = <<template_column>>",
    "baseColumn": "person_id", "templateColumn": "person_id" } }
}
```

**2. The base** [R art/art-monthly-base.json]. Its source is the flat table and two of the
record's own tables:

```json
{ "table": "etl.hiv_monthly_report_dataset_frozen", "alias": "hmrd" }
```

Its columns include fourteen flags for line 3.2 (and fourteen more for line 3.1), each written
out in full:

```json
{
  "type": "derived_column",
  "alias": "on_art_25_above_male",
  "expressionType": "simple_expression",
  "expressionOptions": {
    "expression": "IF(hmrd.on_art_this_month = 1 AND hmrd.age >= 25 AND hmrd.gender = 'M', 1, NULL)"
  }
}
```

Its filters are the period, the place and who is in at all:

```json
{ "filterType": "tableColumns", "conditionExpression": "hmrd.endDate = ?", "parameterName": "endDate" },
{ "filterType": "tableColumns", "conditionExpression": "hmrd.location_id IN ?", "parameterName": "locations" },
{ "filterType": "tableColumns", "conditionExpression": "hmrd.status = 'active'" },
{ "filterType": "tableColumns", "conditionExpression": "(hmrd.started_art_this_month = 1 OR hmrd.on_art_this_month = 1)" }
```

So the whole of "currently on ART", as far as the definition knows, is three column names:
`on_art_this_month`, `status`, and the cell's `age` and `gender`.

**3. The program that fills the flat table** (`AMPATH/etl`,
`generate_hiv_monthly_report_dataset_v1_4.sql`). This is where the rule is:

```sql
when timestampdiff(day,if(rtc_date,rtc_date,date_add(encounter_datetime, interval 30 day)),endDate) <= 30 then @status := "active"
...
case
    when cur_arv_meds is not null AND @status = "active"
        then 1
    else 0
end as on_art_this_month,
```

[lines 346 and 421–425]

**4. The program before that** (`generate_hiv_summary_v15_12.sql`, lines 635–646) decides
`cur_arv_meds` from the visit's answers, found by concept numbers (1255, 1250, 1088, 2154, 2157)
in text packed by the flattening program. The form that asked the question is not kept.

**How the count is made:** the aggregate's query runs over the base's query as a query inside
it; one row of fourteen sums comes back.

**How the patient list is got from a count:** the app asks for the cell by name, say
`on_art_25_above_male`. The library adds to the base's filters, in effect,

```sql
1 = (IF(hmrd.on_art_this_month = 1 AND hmrd.age >= 25 AND hmrd.gender = 'M', 1, NULL))
```

and joins the template on the patient's number. What comes back is the patients' rows. Nothing
says why a patient is in it, and a patient who is not in it has no answer at all. For section 3
the newest program then looks up six more values for each listed patient (blood pressure,
weight and so on) by further SQL written inside the program itself
[R moh-731-ver-2023.service.js 141–196].

### Not verified

- **Which generation the owner means by the original design.** I have taken it to be generation
  one (the indicator list and report files), and described generation two as its successor in
  the same spirit. If he means the base and aggregate pair, part 2 applies just the same.
- **What is in use.** The server's code still loads all three generations. Which of them any
  clinic's screen calls, I cannot tell from the code.
- **Anything about behaviour.** Nothing was run. The SQL shown as "in effect" is my reading of
  the two libraries, not their output.

## 2. Where it is brittle

Each point is shown on a fragment that is in AMPATH's public code today. After each, where the
weakness lives: in the **representation** (how the definition is written) or in the **pipeline**
under it (the programs that build the flat tables).

**1. The definition is SQL kept as text inside JSON.** The machine that reads the file sees a
string. It cannot tell a column from a typing slip, a date from a number, or `AND` from `OR`
until the database runs it, and the database only objects to grammar. The base for line 3.2 has
this as one "column":

```json
"expression": "(SELECT pi.identifier FROM amrs.patient_identifier pi WHERE pi.patient_id = hmrd.person_id AND pi.identifier_type = 8 AND pi.voided = 0 ORDER BY pi.preferred DESC, pi.patient_identifier_id DESC LIMIT 1)"
```

A whole query, with the number 8 standing for a kind of identifier, in a string. In the original
design the pieces are glued by text replacement, and one report file gives the same alias to two
tables: `"alias": "t2"` for `etl.dates` and again for `amrs.location`
[`reports/moh-731-legacy/moh-731-indicator-report.json` 4–8 and 19–23]. _Representation._

**2. A column's name stays while its meaning changes.** The definition's rule is
`hmrd.status = 'active'`. Six versions of the program that fills that column are in the
repository. In four of them:

```sql
-- v1_0 (line 227), v1_2 (282), v1_3 (306)
... ,endDate) <= 90 then @status := "active"
-- v1_4 (346)
... ,endDate) <= 30 then @status := "active"
```

Versions 1.2, 1.3 and 1.4 all create and fill a table named `hiv_monthly_report_dataset_v1_2`.
So the word "active", in the column `status`, of a table of one name, meant up to 90 days late
under one program and up to 30 under the next. In the same way `on_art_this_month` carried its
own 90-day test in v1_0 and borrows `status` from v1_2 on. The definition file has no way to say
which meaning it was written for, and the definition files between them read six differently
named summary and monthly tables (`etl.flat_hiv_summary` in 8 places, `..._v15b` in 114,
`etl.hiv_monthly_report_dataset_v1_2` in 39, `..._frozen` in 107, and two more). _Both: the
pipeline changed the meaning; the representation is why nothing noticed._

**3. One rule is written in many places.**

- _The cells._ "Male, 25 and over, on ART" is a full expression in the base, a sum in the
  aggregate, and a label in the layout file; then the same again for the other thirteen cells,
  and again for line 3.1. Each age band's edges are therefore typed four times in one base file
  alone (male and female, for each of the two lines), and the name `on_art_25_above_male`
  occurs in ten files of the server.
- _The same word, three rules._ The original list has `on_arvs` (`cur_arv_line is not null`),
  `on_art` (`encounter_datetime >= arv_start_date and (coalesce(t1.death_date, out_of_care) is
  null)`) and `on_art_total` (`encounter_datetime >= arv_start_date`), and the flat table has
  `on_art_this_month`.
- _The lateness rule._ "Where there is no return date, the visit date plus 30 days" is written
  as `INTERVAL 30 DAY` on 30 lines of 12 definition files, besides the programs. A lateness
  limit of 90 is written into definition files about forty times (`<= 90` twenty times, `> 90`
  eighteen).
- _Said twice in one file._ The base asks for `hmrd.status = 'active'` and for
  `on_art_this_month = 1`, and the second already contains the first [`etl` v1_4 line 422].
  Harmless today; it is the kind of doubling that goes wrong when one half is changed.

_Representation._

**4. A disaggregation cannot be checked to add up.** Each cell is its own `IF`. There is no
total, and nothing that says the fourteen must make the whole.

- A patient whose sex is recorded as neither M nor F passes the base's filters and is in no
  cell (oddity 30 on the pages). The report does not show that anyone was left out.
- An age band is a pair of numbers typed into a string (`hmrd.age BETWEEN 1 AND 4` in the older
  set). A slip that left a gap or an overlap between two bands would be valid SQL and would not
  be found by anything in the repository.
- In the original design the band's own description is already wrong in one place:
  `"age_below_1": { "expression": "timestampdiff(year,birthdate,@endDate) < 1", "description":
  "by age (< 15)" }`.
- The original computes age from the birth date at the period's end; the newer files read a
  ready-made `hmrd.age`. Whether they agree for every patient, nothing checks.

_Representation._

**5. The words and the rule drift apart.** `on_art_total` (quoted in part 1) is described as "in
care and was prescribed ART at their last clinical encounter"; its expression says nothing of
being in care. Three regimen indicators in the same list (the first is `on_tdf_3tc_efv_400`,
"Total # of patients who are on TENOFOVIR AND LAMIVUDINE AND EFAVIRENZ 400") have the expression
`true`: whatever picks out those patients is somewhere the entry does not name. _Representation: a description nothing
checks is a comment._

**6. Nothing says which form questions a line depends on.** The last thing the definition names
is `hmrd.on_art_this_month`. The concept numbers are two programs away, in text; the form is
nowhere. A form's owner who makes "Return to clinic date" optional has no file to search that
would tell them line 3.2 reads it. _Both: the representation stops at a column name; the
pipeline's flattening drops the form and the group a fact came from._

**7. A count does not open into reasons.** The patient list is the cell's condition turned into
a filter (part 1). It gives who, never why, and never why not. For the two invented patients A
and B of line 3.2, one day apart on a return date, the list would show A and be silent about B.
_Both: the representation has no place for a reason; the flat table keeps the status but not
the dates' arithmetic that gave it._

**8. A missing piece is passed over quietly.** In the library that builds the SQL:

```js
if ((condition.parameterName && condition.parameterName !== '') && (!param || param === '')) {
  console.warn('Filter requires a parameter that was not supplied skipping');
  continue;
}
```

As read, a request that arrives without its `locations` parameter loses the filter
`hmrd.location_id IN ?` and counts every place; without `endDate`, every month. A warning goes
to a log. In the same file, a name in curly brackets that has no value is left in the SQL as it
stands (`if (!data[key]) { return i; }`). The newest MOH 731 program carries its own note that
dates in curly brackets are put into the SQL as text, and guards against it by accepting only
dates of one shape. _Representation, and the small machine that reads it._

**9. No test of any definition.** The SQL-building library has tests of its own (that a filter
becomes a `WHERE`). No definition file has an example with an expected answer. The report
server's tests are about logging in. So "is line 3.2 right?" has no check to run.
_Representation: there is nowhere in it to put an example._

**10. No version and no date that mean anything.** Every definition file read says
`"version": "1.0"`. Three sets of MOH 731 definitions lie side by side, two of them headed
"Ver. July 2023". Nothing says from which month a definition holds, which one a number came
from, or what it replaced. _Representation._

**11. Adding or finding a definition means editing a long program.** A new report is a new
branch among 410 in a program of 4,086 lines, and its files are joined by names in strings
(`"uses"`, `"dataSet"`, `"useTemplate"`). A misspelt name is found when someone asks for the
report. _Representation._

### Which brittleness lives where

| | In the representation | In the pipeline under it |
| --- | --- | --- |
| SQL as text; glued by replacement (1, 8) | Yes | |
| A name whose meaning moves (2) | Cannot say what it expects | Changed the meaning without changing the name |
| One rule in many places (3) | Yes | Also: the same lateness rule in each program |
| Cells that need not add up (4) | Yes | |
| Words and rule drift (5) | Yes | |
| No tie to form questions (6) | Stops at a column name | Flattening drops the form and the group |
| No reason for a patient (7) | No place for one | Keeps the status, not what gave it |
| No test (9), no version or date (10), found by a long program (11) | Yes | The programs have neither |

**Judgement:** a better representation would mend most of this even over today's pipeline. What
it could not mend alone is the meaning of a flat-table column (2) and the lost form (6): those
need either a better way under it (track 2) or a written, checked statement of what each column
means (an improvement "round" the programs in track 1).

## 3. What a good representation must do

Eight properties, written so that a physician can agree or disagree with each. They are used to
judge part 4.

1. **It can be read and approved by someone who knows the report.** A line's rule is in plain
   sentences, and what is approved is what runs, or is checked against what runs.
2. **A count opens into its patients, each with the reason,** and a patient who is not counted
   has a reason as well ("return date 28 February, 31 days late").
3. **It names what it depends on:** the facts, the form questions that supply them, and what an
   unanswered question is taken to mean.
4. **It can be checked on invented patients,** who are part of the definition, with the right
   answer for each, run on every change.
5. **One rule in one place.** "Active", "30 days", an age band, are each written once and used
   by name.
6. **Versions and dates.** It says from which month it holds, what it replaced, and which
   version made a given number.
7. **Disaggregations that must add up.** The cells of a line are made from the line, so that
   their sum is the line's total and anyone left out is shown; and sums across lines that
   should hold are written down and checked.
8. **It can be computed fast enough** for a large programme, without the rule being rewritten
   for speed in a second place.

## 4. The alternatives

Each is shown writing line 3.2 and its data set of fourteen cells, then judged. "Verified" means
read in the thing's own source or current documentation on 25 Dec 2026, by search unless said;
two documentation sites could not be opened from this sitting (the ministry-system
documentation and the world health body's guideline site), so for those I had the search
engine's reading of the pages and not the pages. Everything else is judgement and says so.
Every example below was written by me for this page and has not been run.

### A. AMPATH's representation, mended in place

Keep the base and aggregate files and the library. Add what is missing, as data: the dimensions
written once, the cells generated from them, a statement of which flat-table version each column
is expected from, a list of the facts read, and invented patients beside the file.

```json
{
  "name": "moh731V2023CurrentlyOnArt",
  "holdsFrom": "2023-07",
  "expects": { "etl.hiv_monthly_report_dataset": "v1_4", "status.active": "return date + 30 days" },
  "line": { "alias": "on_art", "where": "hmrd.on_art_this_month = 1" },
  "dimensions": ["ageBandsMoh731Art", "sexMF"],
  "reads": ["currently-on-art.facts.json"],
  "patients": "currently-on-art.patients.json"
}
```

with, once for all reports:

```json
{ "ageBandsMoh731Art": { "on": "hmrd.age", "bands": [[0,0],[1,4],[5,9],[10,14],[15,19],[20,24],[25,null]] },
  "sexMF": { "on": "hmrd.gender", "values": ["M","F"], "otherwise": "shown as left out" } }
```

A small tool writes out the 14 base expressions and 14 sums that are typed by hand today.

**Judged.** Mends 5 and 7 for the cells, and gives 4 and 6 a place. Does not mend 1 (the rule is
still `hmrd.on_art_this_month = 1`, whose meaning is two programs away), 2 (still a filter, no
reason) or the first brittleness (the `where` is still SQL in a string). `expects` is a promise
nothing can check unless the programs also say what version they are. **For:** smallest change;
AMPATH's team could take it back. **Against:** it polishes the layer where the least of the
rule lives. _All judgement; nothing to verify._

### B. The definition page with a fact list a machine can read (as in this repository)

The page (`docs/reports/moh-731/currently-on-art.md`), its invented patients
(`currently-on-art.patients.json`), and the fact list planned in step 6 of the plan:

```json
{
  "line": "3.2", "page": "currently-on-art.md", "confirmed": false,
  "facts": [
    { "fact": "return date", "concept": 5096, "empty_means": "visit date plus 30 days" },
    { "fact": "ART plan", "concept": 1255, "answers_that_matter": [1107, 1260], "empty_means": "as at the earlier visit" },
    { "fact": "regimen started", "concept": 1250, "empty_means": "as at the earlier visit" }
  ],
  "visit_kinds": "the thirty clinical kinds"
}
```

The data set is the page's first part in words: "fourteen cells: seven age bands for each of
male and female".

**Judged.** Best of all on 1 (it is the only one written for a physician), 3 and 4, and it has
a mark for whether it is confirmed. It does not compute anything: 2, 7 and 8 are somebody
else's program, and "one rule in one place" (5) holds only if that program is written from the
page and nothing else. Its weakness is exactly brittleness 5 above at a larger scale: a page is
a description, and a description nothing checks drifts. **For:** it exists; it is what a
physician can sign. **Against:** alone, it is a specification, not a representation a machine
can run. _Verified: it is in this repository. The rest is judgement._

### C. A typed definition in code: a pure function for one patient

As the engine's clinical package does for ages and return dates (`engine/packages/clinical`:
small functions with no database, no clock and no screen, each with its tests beside it). A
line's rule is one function: the patient's facts and a month go in; an answer with its reason
comes out.

```ts
export const ACTIVE_DAYS_LATE = 30;          // written once; every line uses the name

export function active(v: MonthsVisit, monthEnd: CalendarDate, person: Person): Status {
  if (person.died && before(person.died, firstDay(monthEnd))) return no('died before the month');
  const due = v.returnDate ?? addDays(v.date, 30);
  const late = daysBetween(due, monthEnd);
  return late <= ACTIVE_DAYS_LATE
    ? yes(`${late} days after the return date: active`)
    : no(`${late} days after the return date: a defaulter`);
}

export const currentlyOnArt = line({
  id: 'moh731.3.2', holdsFrom: '2023-07', page: 'currently-on-art.md',
  reads: [RETURN_DATE, ART_PLAN, REGIMEN_STARTED, CURRENT_REGIMEN, REPORTED_CURRENT, REPORTED_PAST],
  counted(p, month) {
    const v = monthsVisit(p, month);                    // last clinical visit on or before the end
    if (!v) return no('no clinical visit on or before the month end');
    const a = active(v, month.end, p.person);
    if (!a.yes) return a;
    const r = regimenOnRecord(p, v);                    // the six steps of the page, in order
    return r.yes ? yes(`${a.why}; ${r.why}`) : no(r.why);
  },
});
```

The data set, in the same language, as a value and not as logic:

```ts
export const moh731Section3 = dataSet({
  period: 'month', place: "the month's visit's location",
  dimensions: { age: AGE_BANDS_MOH731_ART /* at the month end */, sex: SEX_M_F },
  lines: [{ line: currentlyOnArt, by: ['age', 'sex'], codes: 'HV03-015..028' }],
});
```

**Judged.** Strong on 2 (the reason is the function's return value, for the counted and the
not counted alike), 4 (the invented patients are its tests), 5 (a rule is a named function; a
second use is a call) and 6. On 3, `reads` is a list beside the function; it is honest only if
a check shows the function reads nothing else (it can: give the function a record with one fact
removed and see whether any answer moves). On 7, the cell is computed from the patient, so each
counted patient is in exactly one cell or is reported as in none. On 1 it is weak alone: a
physician does not read this; they read the page, and trust rests on the invented patients
agreeing. On 8: a function per patient is slow if run from nothing for each report (judgement;
the plan's step 10 measures it), which is why its answers are stored as rows. **For:** the
compiler finds a misspelt name or a date used as a number before anything runs; nothing new to
learn for whoever keeps the engine. **Against:** only a programmer can write or change a rule;
it is this project's own shape, not a standard. _Verified: the clinical package's style, in
this repository. The rest is judgement._

### D. A standard measure language: HL7 CQL with a FHIR Measure

A standard pair: the rule is written in Clinical Quality Language against the record seen as
FHIR resources; a `Measure` resource names the populations and the stratifiers (the
disaggregations) by pointing at named expressions; evaluating it gives a `MeasureReport`, with a
count for each stratum and, if asked, the list of subjects.

```cql
library MOH731CurrentlyOnART version '2023.07'
using FHIR version '4.0.1'
include FHIRHelpers version '4.0.1'
parameter "Measurement Period" Interval<DateTime>
context Patient

define "Months Visit":
  Last([Encounter: "Clinical Visit Kinds"] E
    where E.period.start on or before end of "Measurement Period"
    sort by start of period)

define "Due Date":
  Coalesce(
    Last([Observation: "Return To Clinic Date"] O
      where O.encounter.reference = 'Encounter/' + "Months Visit".id).value as FHIR.dateTime,
    start of "Months Visit".period + 30 days)

define "Active":
  "Months Visit" is not null
    and difference in days between "Due Date" and end of "Measurement Period" <= 30

define "Numerator": "Active" and "Regimen On Record"
define "Age Band": /* case on AgeInYearsAt(end of "Measurement Period") */
define "Sex": Patient.gender
```

and in the Measure: `population: numerator → "Numerator"`, `stratifier: component "Age Band"`,
`component "Sex"`.

**Judged against the properties.** 5, 6 and 7 are designed in (libraries are versioned and
included by name; stratifiers are computed from one population). 4 has a home (test cases as
bundles of resources, with the expected report). 2: the report can list subjects, and the
engine can return the value of every named definition for a patient, which is most of a reason;
it is not a sentence. 3: the engine can derive the data a library requires, in terms of FHIR
resources and codes, not form questions. 1: CQL is more readable than SQL, and still not what
a physician would approve; the page stays.

**What it costs to adopt, honestly.**

- The record must be offered as FHIR, with AMPATH's concepts as codes. OpenMRS has a FHIR module
  (not checked here whether this distribution carries it, or how complete its observations are).
- "Regimen on record" is carry-forward across all earlier visits with six ordered cases;
  "the month's visit" is the last of thirty kinds of encounter. Both can be written in CQL
  (judgement), and both are the kind of logic CQL examples rarely show. The sketch above leaves
  the hardest definition unwritten on purpose.
- An engine must be run. An engine evaluates patient by patient over resources, so speed at
  AMPATH's size is an open question (judgement; no figure found).
- People must learn two standards, and the tools' own failure messages.

**What tooling exists today (verified by search of current documentation).**

- An open-source reference engine and translator, kept by the CQL community's own project; its
  engine code has been merged into the language's main repository, which names CQL 2.4 as
  under development.
- The open-source HAPI FHIR server documents a "clinical reasoning" part that implements the
  `$evaluate-measure` operation, giving a `MeasureReport` for a measure, a period and a set of
  subjects; its documentation says it supports CQL only for the population criteria.
- A JavaScript engine and a measure-execution package exist as public packages (seen in search
  results; their state not read).
- The world health body's guideline for HIV, in its "computable" form, publishes indicators as
  FHIR Measures with CQL, including one for people on ART at the end of the period; the search
  showed that guide as version 1.0.0, marked draft, experimental and for trial use. **I could
  not open the guide itself**, so I do not know its definition of "on ART" or how it treats a
  late patient.
- **Not found:** any OpenMRS module that evaluates CQL or a FHIR Measure inside the backend. My
  search returned nothing; that is not proof there is none.

**For:** it is the only alternative that is a standard for the rule itself; a national or
international definition could be taken as published and compared with AMPATH's. **Against:**
the largest adoption cost on this page, for a team of this size, before one line is counted; and
AMPATH's rules are local and carry-forward-heavy, which is where a standard helps least.

### E. OpenMRS's Reporting module: cohort and indicator definitions

A report is built in Java from named parts: a _cohort definition_ (a group of patients), an
_indicator_ over a cohort, _dimensions_ (each a set of named cohorts, such as male and female),
and a _data set definition_ that makes columns from an indicator and dimension options.

```java
CohortIndicatorDataSetDefinition dsd = new CohortIndicatorDataSetDefinition();
dsd.addDimension("age", map(ageBandsAtEndDate, "effectiveDate=${endDate}"));
dsd.addDimension("gender", map(genderDimension, ""));
CohortIndicator onArt = cohortIndicator("Currently on ART", map(currentlyOnArtCohort, "onDate=${endDate}"));
dsd.addColumn("HV03-028", "Currently on ART, male, 25 and over", map(onArt, "endDate=${endDate}"), "gender=M|age=25+");
// ... thirteen more addColumn lines
```

and `currentlyOnArtCohort` is a cohort definition: either composed from the module's own (had
an encounter of these types, has an observation of this concept) or, for a rule like
carry-forward, a definition written in SQL or in code.

**Judged.** 7 is good: a column is an indicator cut by dimension options, so cells come from one
cohort (though a patient in no option of a dimension is still silently in no column). 2 is
half: a column opens into its cohort, the who, not the why. 5 is fair (cohorts are reused by
name). 1, 3, 4, 6: nothing in the module; the rule for a hard cohort ends as SQL or Java. 8:
computed on the live record inside the backend, with the cautions the earlier page read.
**Verified, from the module's source at commit `fe60657` (3 Dec 2026), fetched by `git clone`:**
`CohortIndicatorDataSetDefinition` has `addDimension` and `addColumn(name, label, indicator,
dimensionOptions)`, and its own comment gives the options as "something like
gender=male|age=adult". **Verified by search:** its documentation says reports are stored by
serialisation and may not go on working in later releases; a Kenyan distribution builds its
ministry reports on this module with its own layer over it. **Not verified:** how that
distribution writes "currently on ART". **For:** the community's own model, and its shape
(cohort, indicator, dimension, data set) is the right shape. **Against:** the rule itself is
no more readable or checkable than today, and it lives inside the backend.

### F. DHIS2's indicators and program indicators: what the ministry's system expects

DHIS2 is the aggregate system health ministries commonly run; I take Kenya's to be one
(believed, not checked). It matters in two ways.

_As the receiving end._ An aggregate value is addressed by a **data element** ("Currently on
ART"), a **category option combination** (male, 25 and over), a **period** (March 2030) and an
**organisation unit** (the facility). Disaggregation is a named, reusable thing: categories
(sex; age band) with options, combined into a category combination that a data element is
given. An **indicator** is a formula over such values with a numerator and a denominator.

```
data element   MOH 731 Currently on ART          category combination: ART age band × sex
value          dataElement=<3.2>  categoryOptionCombo=<25+, Male>  period=203003  orgUnit=<facility>  value=412
indicator      numerator  #{<3.2>}                denominator  #{<people living with HIV, estimate>}
```

_As a place to compute._ Where DHIS2 itself holds patient-level events, a **program indicator**
has an expression, a filter, an aggregation type and "analytics period boundaries":

```
analytics type   enrollment          aggregation   count
expression       V{enrollment_count}
filter           d2:daysBetween(#{<visit stage>.<return date>}, V{analytics_period_end}) <= 30
                   && d2:hasValue(#{<visit stage>.<regimen>})
```

**Judged.** As a description of the data set it is the best on this page for 7: the cells of a
line exist only as combinations of declared categories, so totals are sums by construction, and
codes, periods and places are first-class. That is worth copying. As a place for the rule it
fails: an expression is a string again (1), there is no reason (2), no invented patients (4),
and "the last of the earlier visits that answered" is beyond what a filter over one stage's
latest value can say (judgement). **Verified by search of DHIS2's documentation:** program
indicators have an expression and a filter; boundaries default to the reporting period and can
be moved or given a custom expression; `V{analytics_period_end}` and `d2:daysBetween` exist,
with a documented filter of the shape above (`... V{analytics_period_end}) <= 84`). **I could
not open the documentation site itself.** **Not verified:** whether a program indicator can now
be split by categories; how Kenya's system addresses MOH 731's cells. AMPATH's own older layout
gives each cell its own code (`"ref": "HV03-014"`), which suggests one data element for each
cell and not one element with categories; that is a guess. **For:** whatever is chosen must be
able to hand its numbers over in this shape. **Against:** not a home for AMPATH's rules.

### G. A metrics layer, or semantic layer, as analytics tools use

A file declares, over a table, the _measures_ (things to count or sum), the _dimensions_ (things
to split by) and the joins; any tool then asks for "this measure by these dimensions" and the
layer writes the SQL. Over the better way's table of one row for each patient for each month:

```yaml
cubes:
  - name: patient_month
    sql_table: reports.patient_month
    dimensions:
      - { name: month, sql: month_end, type: time }
      - { name: location, sql: location_id, type: number }
      - { name: sex, sql: sex, type: string }
      - { name: art_age_band, sql: art_age_band, type: string }
    measures:
      - name: currently_on_art
        type: count
        filters: [{ sql: "{CUBE}.line_3_2 = 1" }]
```

Line 3.2 by age band and sex is then a request, not fourteen definitions.

**Judged.** Good on 5 and 7 for everything after the row exists (one measure, dimensions
written once, any total is the same measure with fewer dimensions) and on 8 (such layers come
with ways to keep ready-made sums). Silent on where `line_3_2` came from: 1, 2, 3 and 4 are
untouched. It is a better generation two (the aggregate file), not a better indicator
definition. **Verified by search:** one widely used layer's makers list its supported databases
and MySQL is not among them; a second documents a MySQL connection; a third, a small query
language with reusable measures, lists MySQL among its databases in its current pages while
some older pages of its own do not. None was installed. **For:** the right idea for the
counting step, and it is where the wish for speed is best met. **Against:** another service to
run, or another language, for something a `GROUP BY` over a good table already does at this
size (judgement, until the plan's step 10 measures it).

### Side by side

"Yes" means the representation itself gives the property; "place" means it has somewhere to put
it but nothing enforces it; "no" means it must come from elsewhere.

| Property | A mended | B page | C typed code | D CQL | E Reporting | F DHIS2 | G metrics |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Read and approved | no | **yes** | no | partly | no | no | no |
| 2 Patients with reasons | no | no | **yes** | partly | who, not why | no | no |
| 3 Names what it depends on | place | **yes** | checked list | resources, not questions | no | no | no |
| 4 Invented patients | place | **yes** | **yes** | **yes** | no | no | no |
| 5 One rule in one place | cells only | if obeyed | **yes** | **yes** | fair | cells only | cells only |
| 6 Versions and dates | place | place | **yes** | **yes** | no | partly | no |
| 7 Must add up | cells | no | **yes** | **yes** | mostly | **yes** | **yes** |
| 8 Fast | as today | no | stored rows | unknown | slow, live | n/a | **yes** |
| A standard others share | no | no | no | **yes** | community | **yes**, receiving end | no |

All of this table is judgement, resting on what parts 1 and 4 verified.

## 5. Recommendation

**A definition is three things kept together, and a machine checks each against the others.**

1. **The page** (alternative B), for the physician: the rule in sentences, what looks
   unintended, the invented patients, the mark. It stays the thing that is approved.
2. **The rule as a typed function for one patient and one month** (alternative C), written from
   the page and nothing else, returning: counted or not, the cell, the reason in words, and the
   facts it read. Shared rules ("the month's visit", "active", an age at the month's end) are
   functions used by name, each written once.
3. **The data set as plain data** (the lesson of F and G): a file with no logic in it, which a
   schema checks, saying which lines, which dimensions, which codes, which period and place,
   and which sums must hold.

Then, taken from the others: the cells are counted by ordinary `GROUP BY` over the stored rows
(G's idea, without G's service); the results can be written out in the ministry system's shape
(F) and, if ever wanted, as a standard measure report (D), because a data set file already
knows every cell's code, period and place.

**What ties them, so that they cannot drift as AMPATH's description and expression did:**

- the page's invented patients are the function's tests: every answer and, where the page gives
  one, every cell;
- the fact list is not typed twice: the function declares what it reads, a check removes each
  declared fact in turn and shows an answer can move, and shows no undeclared fact is read; the
  list for the form warning (step 6) is written out from that declaration and compared with
  part 3 of the page;
- the data set file's lines must each name a function that exists and a page that exists, and
  its `holds_from` must match theirs;
- every stored row carries the version of the rule that made it.

### How a data set definition is represented

```json
{
  "data_set": "moh-731-section-3",
  "report": "MOH 731 (Ver. July 2023)",
  "holds_from": "2023-07",
  "confirmed": false,
  "period": { "kind": "month", "facts_as_at": "the month's last day", "released": "frozen once released" },
  "place": { "counted_at": "the location of the month's visit", "reported_for": "the facility" },
  "dimensions": {
    "art_age_band": { "age_at": "the month's last day",
                      "bands": ["<1", "1-4", "5-9", "10-14", "15-19", "20-24", "25+"] },
    "sex": { "values": ["F", "M"] }
  },
  "lines": [
    { "line": "3.1", "rule": "moh731.3.1", "page": "starting-art.md",
      "by": ["art_age_band", "sex"], "codes": "HV03-01 to HV03-014",
      "ampath_cells": "started_art_{band}_{sex}" },
    { "line": "3.2", "rule": "moh731.3.2", "page": "currently-on-art.md",
      "by": ["art_age_band", "sex"], "codes": "HV03-015 to HV03-028",
      "ampath_cells": "on_art_{band}_{sex}" }
  ],
  "must_hold": [
    "for every line: the cells add up to the line's total, less the patients listed as in no cell",
    "3.5 Established + 3.5 Not established = 3.2 total"
  ]
}
```

- **Rows** are the lines. **Columns** are the combinations of the dimensions a line is cut by.
  A band is written once, as its edges; the fourteen cells are never typed.
- **Period and place** are stated, including the two things today's files leave to the reader:
  as at which day a patient's age and status are taken, and at which place a patient is counted.
- **`must_hold`** is where a physician's expectation about the sheet goes. The second example
  is one the pages already flag as not holding in AMPATH's code (oddity 15); written here, it
  would be reported every month until it is either mended or struck out on purpose.
- **A patient in no cell** (sex recorded as neither F nor M) is listed, not dropped.
- **Which cell code is which band and sex** is not written above because I did not verify the
  order on the ministry's form; the file would hold each code.

### Line 3.2 in the recommended form

The page is as it stands. The rule is the function shown under alternative C. The row it leaves
for invented patient B, March 2030:

```json
{ "patient": "B", "month": "2030-03", "line": "3.2", "rule_version": "2023-07/1",
  "counted": false, "cell": null,
  "why": "31 days after the return date (28 Feb 2030): a defaulter",
  "read": { "visit": "10 Feb 2030", "return date": "28 Feb 2030" } }
```

and for A the same with `"counted": true`, a cell, and "30 days after the return date (1 Mar
2030): active; current regimen answered at the visit".

### How it serves both tracks

- **Track 1 does not change.** The replica runs AMPATH's base and aggregate files and AMPATH's
  programs as they are. Nothing here edits or replaces them.
- **Compared, cell by cell.** The data set file gives each cell AMPATH's own name for it
  (`on_art_25_above_male`). So for each cell the replica's count is laid beside the new count,
  and where they differ, the replica's patient list for that cell (AMPATH's own mechanism, part
  1) is laid beside the new rows: the patients in one and not the other, each with the new
  way's reason. This is the three-way table of the earlier page's part 6, made finer.
- **Generated, for the cells only.** From the data set file a small tool can write the text of
  the fourteen `IF(...)` expressions and fourteen sums and compare it with AMPATH's files, line
  by line. That turns brittleness 3 and 4 into a check on AMPATH's own files: a band edge that
  differs between AMPATH's base and the declared bands is found by reading, without running
  anything.
- **Not generated, for the rule.** The rule of line 3.2 lives in AMPATH's SQL programs, not in
  its definition files. The new function cannot be turned into those programs, and should not
  be: a generated copy would no longer be AMPATH's. There the two are compared by their answers
  on the invented patients, never by their text.
- **A column's meaning, written down (brittleness 2).** For each flat-table column a line of the
  replica reads (`status`, `on_art_this_month`), the data set file's rule gives the meaning the
  new way computes. If a later version of AMPATH's program changes "active" again, the invented
  patients A and B change sides in the replica and not in the new way, and the comparison says
  so on the day the program is fetched.

### What it gives up

- **It is not a standard.** Nobody else's tool reads these files. A definition published by a
  ministry or the world health body in CQL could not be dropped in; it would be rewritten as a
  function and compared on patients. If sharing rules with others matters more than I have
  assumed, D deserves a trial of its own before this is built on (see "unsure").
- **A physician cannot write or change a rule.** They read the page and the patients; a
  programmer writes the function. The page and the function are two texts, and only the
  patients hold them together: a case nobody invented is a case nothing checks.
- **No screen for building a report,** as OpenMRS's module and DHIS2 have.
- **It is tied to the language the engine is written in.**
- **It does not mend AMPATH's files.** Alternative A would, and AMPATH could take that back; this
  only checks them from outside.
- **Speed is promised, not shown.** It rests on stored rows and the plan's step 10.

### Alternatives to the recommendation, argued

- _D, the standard, as the rule's home._ For: one text that is both readable-ish and run;
  versions, libraries and stratifiers designed in; others publish in it. Against: the cost in
  part 4, before a first count, and that its strength (shared definitions) is the property the
  owner has not asked for. Kept open as an export, and as a question in "unsure".
- _A, mend AMPATH's in place, and stop there._ For: smallest, and useful to AMPATH. Against: the
  rule is not in those files.
- _B alone: pages, and any program that passes the patients._ For: no new shape at all; it is
  what the plan already has. Against: without a stated shape for the rule and the data set,
  each line's program will differ, and the cells will be typed fourteen at a time again.

## 6. The smallest experiment

**The question:** is the recommended representation better at the thing the owner named,
brittleness, or only different?

**What is done.** For lines 3.1 and 3.2, two representations stand side by side, each with the
same sixteen invented patients as its test: AMPATH's own files and programs in the replica; and
the recommended three (page, function, data set file). A sitting that builds nothing writes ten
planted changes beforehand, of kinds part 2 showed really happen, and for each says in advance
what a careful reader would want noticed:

1. "active" changed from 30 days to 90 in the rule's source;
2. one age band's edge changed in one place only;
3. a cell's sum pointed at its neighbour's column;
4. a patient whose sex is recorded as neither F nor M added;
5. the return-date question made optional on the form;
6. the ART plan's "Stop all" answer removed from the form;
7. the request sent without its place;
8. the page's sentence on death changed, the rule left alone;
9. a second copy of the lateness rule added with a different number;
10. a new age band (25 and over split at 50) asked for.

Each is applied to each representation in turn, and one question is asked: **did anything in the
representation's own checks say so, without a person reading the code?** For the tenth: how
many places had to be edited.

**Predicted beforehand.**

- AMPATH's representation with the invented patients as its test: notices **4 of 10** (1, 2 and
  3 where an invented patient sits on that edge or in that cell; 7 perhaps, as a count that is
  plainly too large). For the tenth: at least 12 edits in at least 5 files.
- The recommended representation: notices **9 of 10**. The one it misses is 8, unless the
  changed sentence happens to change an invented patient's answer. For the tenth: 1 edit in 1
  file, plus the page.

**What the result means.** A gap of 5 as predicted: the recommendation is better on the owner's
own ground. A gap under 3: it is merely different; it is dropped, the pages and AMPATH's files
mended in place (A) are kept, and this page says it was wrong. If the recommended form notices
fewer than 7: the ties between its three parts are weaker than claimed; back to a document
sitting.

**Budget and stop.** 45 minutes and $10 for the sitting that writes the ten plants and the
expected notices; then one building sitting of 90 minutes and $25. At budget it stops and
reports how many of the ten were tried.

**Where it goes in the plan** (proposed; `docs/design/reports-and-etl.md` is not edited):

- **A new step 6b, after step 6 and before step 7.** It needs what steps 2 to 6 make: the
  replica's rows and cells for 3.1 and 3.2 (steps 2, 4, 5), the calculator for both lines
  (steps 3, 4), and the fact lists (step 6). It must come before step 7, because step 7 writes
  four more lines in whatever shape exists by then, and that is the moment the shape becomes
  expensive to change.
- **One small change to step 3,** so that the experiment has something to test: the calculator
  for line 3.2 is written as one function that returns the answer, the reason and the facts it
  read (it already must print the first two). No budget change.
- Nothing else in the plan moves. If step 6b fails, step 7 goes ahead with pages and
  calculators as planned.

## 7. Three questions for the owner

Each stands on its own. None is about tooling.

**1. When a number from these reports was wrong or doubted, what had usually happened?**

Example: reading the code, I found that "active" meant up to 90 days late in the programs of
one period and up to 30 days in the next, with nothing in the report's own definition changing.
A clinic's "currently on ART" would have dropped that month with no patient doing anything
different.

- _The rule had changed underneath, and nobody who read the report knew._ If this is the common
  one, the first effort goes into versions, dates, and a check that shouts when a rule's
  meaning moves.
- _A form had changed, and a line quietly stopped seeing an answer._ Then the first effort goes
  into each line naming its questions and the warning to a form's owner.
- _Nobody could say which patients made the number, so a doubt could not be settled either
  way._ Then the first effort goes into every count opening into patients with reasons.

**Recommended: the third first,** because it is what makes the other two findable when they
happen, and it serves a clinic every month and not only on the day something breaks. But this
is the one question where the owner's memory of what actually hurt should overrule the
recommendation outright.

**2. Who must be able to change a definition without asking a programmer?**

Example: the ministry splits "25 and over" into "25 to 49" and "50 and over" from next January.
Or: the ministry says a patient is lost after 28 days, not 30.

- _Nobody: a records or reports person asks, a programmer changes it, a physician approves the
  page and the invented patients._ Safer; every change is checked the same way. But every
  change waits for a programmer, and in the original design, as I read it, the hope was that a
  definition was data that a non-programmer could edit.
- _A trained reports person changes it themselves, in a table or a screen._ Faster, and the
  people closest to the ministry's forms hold the pen. But a rule changed in a screen is a rule
  changed without invented patients, which is how a count comes to mean something nobody chose.

**Recommended: split it.** The layout of the sheet (bands, cells, codes, which lines, the number
of days where a rule has a number) is a table that a trained reports person may change, and the
checks run on their change. The rule itself (what "on ART" means) is changed by a programmer
from a changed page. The first example is then theirs to make; the second is theirs to make
only because "30" is written once as a named number.

**3. When two reports use the same word with different rules, is that one definition or two?**

Example: in AMPATH's files, "in care" in the original indicator list means no more than 90 days
after the return date; "active" in the monthly HIV report now means no more than 30; a funder's
report may use 28. All three are called by nearly the same name on a screen.

- _One shared rule, "late by no more than N days", with N stated for each report._ Then the
  reports differ in one visible number, a patient's status can be explained in the same
  sentence everywhere, and two reports can be reconciled ("these 40 patients are between 31 and
  90 days"). But it forces a decision that the rules really are the same apart from N, which
  may not be true (one may count from the visit, another from the refill).
- _Each report keeps its own rule, whole._ Then each matches its owner's wording exactly and
  can change alone. But the same patient is "in care" on one screen and "defaulted" on another
  with nothing to say why, which is today's position.

**Recommended: one shared rule with the number stated for each report,** and a report allowed to
differ in kind only by saying so on its page. The owner knows whether the differences were ever
meant, or only grew.

## 8. What I am unsure of

- **Whether any of this was run right.** Nothing was run. Every "as read" is a reading; the SQL
  shown as produced by the libraries is what their code says, not their output.
- **Which design the owner calls the original,** and how much of generation one any screen
  still uses. The server loads it; I cannot see who calls it.
- **Whether the change from 90 days to 30 in "active" was ever live at the same time as
  definitions written for 90.** I read versions lying side by side in a repository. A
  deliberate, announced change would look the same in the files. It shows what the
  representation could not notice, not that anyone was misled.
- **That a request without its place counts every place.** Read from the library's code; the
  server's own programs may refuse such a request earlier. Not traced.
- **The standard measure language.** I could not open the world health body's guide or its HIV
  measures; I know of them from a search engine's summary. I have not run an engine. My view
  that AMPATH's carry-forward rules are awkward in CQL is judgement from the language as I know
  it, not from trying. I found no OpenMRS module for it and that is not proof of absence. If
  the owner cares that definitions be shared with a ministry or with other programmes, this
  alternative has been judged too cheaply here and deserves its own sitting.
- **DHIS2.** Its documentation site could not be opened; what is said rests on search results,
  some of older versions. Whether Kenya's national system is DHIS2 today, how it addresses MOH
  731's cells, and whether program indicators can be split by categories: not verified.
- **The metrics layers** were looked up, not used; for one, its own pages disagree about MySQL.
- **OpenMRS's Reporting module** was read in its source for the one class named, and not run.
- **The ministry's cell codes.** The definition files give the range HV03-015 to HV03-028 for
  line 3.2; which code is which band and sex I did not verify, and the older layout files use
  the same codes for other lines of an older sheet.
- **The experiment's predictions** are guesses. In particular "4 of 10" for AMPATH's
  representation depends on which edges the sixteen invented patients happen to sit on, and the
  plants are named here by the same sitting that recommends, which is why a different sitting
  must write them out and may replace them.
- **Whether the "reads" check can be made honest:** that removing a declared fact and watching
  for a moved answer really shows a function reads nothing else. It is a sound idea on paper
  and I have not seen it done for rules with carry-forward.
- **Something that looked like a person's details.** One program of AMPATH's public report
  server holds, in a variable its authors call mock data, what reads like one person's name,
  identifiers and dates. It may be invented. It was not copied, is not quoted here, and nothing
  on this page rests on it. It is said here because a sitting that meets such a thing is asked
  to say so.
- **How long this took.** The machine's clock barely moved through the sitting; my estimate is
  about an hour.

## Where this was read

- This repository: `docs/design/reports-and-etl.md` whole; the decisions page;
  `docs/reports/README.md`; the MOH 731 index, the page and patients file for line 3.2, and the
  list of 38 oddities; the clinical package's file list and one of its files.
- `AMPATH/etl-rest-server` at `0321a07`: `reports/indicators.json` in part,
  `reports/moh-731-legacy/` two files in part, `etl-factory.js` by search,
  `service/indicator-processor/` whole; `service/moh-731/ver-2023/art/` whole and the program
  beside it whole; the older on-ART base and aggregate; the layout files;
  `app/reporting-framework/` three programs in part. No settings file was opened.
- `AMPATH/ampath-json2sql` at `775f70b` and `AMPATH/ampath-json-query-gen` at `1e931cf`: their
  source whole; their tests by size only.
- `AMPATH/etl` at `f2c02d9`: the lines of four versions of the monthly dataset program that set
  `status` and `on_art_this_month`, and the tables they create.
- `openmrs/openmrs-module-reporting` at `fe60657`: one class.
- Public documentation, by search, 25 Dec 2026: the HAPI FHIR server's clinical reasoning
  pages; the CQL project's repositories; the HIV guideline's measure index (summary only);
  DHIS2's user manuals (summaries only); OpenMRS's wiki on the Reporting module; three metrics
  layers' own pages.
