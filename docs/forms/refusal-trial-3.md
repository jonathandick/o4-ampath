# What a refusal keeps: the further short trial of section 17

**Verdicts**

1. **Two saves: both are taken, in either order.** The provider first or the struck diagnosis
   first, the second save was taken every time. An encounter with a struck diagnosis **can** still
   change its provider. Together in one request it was refused every time, with the diagnosis
   struck or replaced; with a diagnosis only added it was taken. No refusal here kept anything.
2. **A refused create recorded nothing.** No encounter, order, diagnosis, observation or provider
   row, in 300 refused creates.
3. **Yes, part is kept.** An ordinary 400 on an edit that strikes a held order and adds one
   **keeps the strike**: the test is cancelled and its replacement is not ordered. Every time,
   with no change of provider anywhere in the edit.
4. **An observation's own date set back after a date change is kept**, and stays through another
   date change. 40 of 40.

## What this means

**For the stop's words** ("save the change of provider, then remove the diagnosis"): they hold.
The order they give works, and so does the other order, so the user is not trapped either way.
The stop's condition (a provider set and a diagnosis to void) is neither too narrow nor too wide
on these rows: it covers a replaced diagnosis, which is refused, and leaves alone an added one,
which is taken.

**For the rule that a refused create records nothing:** it stands, and now rests on creates that
carried diagnoses and test orders, checked by the look, by asking for the patient's orders and
diagnoses, and in the database.

**What does not stand is section 17, part 1's "with it in, no known edit reaches the false
message".** Item 3 reaches it with the stop in place. The stop closes one cause of the 400; any
other 400 on an edit that strikes a test and adds one does the same, and the panel would say
"Not saved. Nothing was recorded." The read after every refusal (section 17's second piece) is
what cures it, and it is more urgent than "a general cure for shapes nobody has met". It also
reaches past the six forms named there: by section 17's reading of the form files, the lab order
form has test orders and no diagnosis question, so the stop never touches it.

How reachable: the 400s here were made by plain REST calls. By reading only, the engine takes the
server's limits as a number's range (`engine/packages/forms/src/reader/read.ts`), so an
over-limit number is probably held back before it is sent. Which ordinary causes get past the
engine was not tried.

## What the server keeps of a refused edit

In every row of item 3 the pattern was the same, 20 of 20. **An order added in the refused
request is what makes something stick**; the new order itself is never kept.

| The refused request holds               | Kept afterwards      |
| --------------------------------------- | -------------------- |
| a held order struck **and** a new order | the strike           |
| a new date **and** a new order          | the date             |
| a new date, a strike and a new order    | the date, the strike |
| a strike, no new order (date or not)    | nothing              |
| a new order, no strike, no date         | nothing              |
| a new date, no order struck or added    | nothing              |
| a diagnosis or an answer struck         | nothing              |

Two requests keep the date out of the first one (it goes second, with no order), so they protect
the date and not the struck order.

## How it was tried

Plain REST calls shaped as the engine's data layer sends them, added to the kept script
`two-request-trial.mjs` (`TRIAL=3`; see its head). The Docker test backend of
`engine/openmrs/docker-compose.yml`, reset by `engine/harness/reset.sh`, made-up patients only.
Every row was run 20 times, a new patient each time. "Kept" was judged from the database's rows
for that patient (encounter, observations, orders, diagnoses, providers, the voided too) before
and after, and from the encounter read back.

```sh
cd engine && harness/reset.sh && cd .. && TRIAL=3 node docs/forms/two-request-trial.mjs 20
```

The engine and its checks were not changed, and its screen was not run.

## Item 1: two saves, and the stop's condition

"Taken" is of 20. Every save taken was held as meant.

| Row         | First save                                 | Taken | Second save                                | Taken |
| ----------- | ------------------------------------------ | ----- | ------------------------------------------ | ----- |
| 1a-full     | provider                                   | 20    | diagnosis replaced, order struck and added | 20    |
| 1a-struck   | provider                                   | 20    | diagnosis struck                           | 20    |
| 1b-struck   | diagnosis struck, none left                | 20    | provider                                   | 20    |
| 1b-replaced | diagnosis replaced                         | 20    | provider                                   | 20    |
| 1b-one-left | one of two diagnoses struck                | 20    | provider                                   | 20    |
| 1b-full     | diagnosis replaced, order struck and added | 20    | provider                                   | 20    |

1a-full had a third save, the provider changed back to the first one: taken 20.

| Row         | One request                           | Taken | Refused | Kept anything |
| ----------- | ------------------------------------- | ----- | ------- | ------------- |
| 1c-control  | provider, diagnosis struck            | 0     | 20      | no            |
| 1c-replaced | provider, diagnosis replaced in place | 0     | 20      | no            |
| 1c-added    | provider, diagnosis added             | 20    | 0       |               |

## Item 2: refused creates

Each row: 20 creates, each for a new patient. After each, the search at the create's instant (as
`findAt` asks it), `GET /order?patient=…&includeAll=true`,
`GET /patientdiagnoses?patientUuid=…&fromDate=2020-01-01` (without `fromDate` it answers empty
even when there is a diagnosis), and the database. The control, a create with a diagnosis and an
order that is taken, was found by all four, 20 of 20.

| Cause of the refusal                                   | The create also carried      | Status | Anything recorded |
| ------------------------------------------------------ | ---------------------------- | ------ | ----------------- |
| a number over the server's limit                       | observations only            | 400    | nothing           |
| the same                                               | a diagnosis                  | 400    | nothing           |
| the same                                               | a test order                 | 400    | nothing           |
| the same                                               | a diagnosis and a test order | 400    | nothing           |
| a concept the server lacks                             | observations only            | 400    | nothing           |
| the same                                               | a diagnosis                  | 400    | nothing           |
| the same                                               | a test order                 | 400    | nothing           |
| the same                                               | a diagnosis and a test order | 400    | nothing           |
| a diagnosis with a certainty the server lacks          | a test order                 | 400    | nothing           |
| the second of two diagnoses, its place's name too long | a test order                 | 400    | nothing           |
| an order for a test the server lacks                   | a diagnosis                  | 400    | nothing           |
| the second of two orders, the same                     | a diagnosis and a good order | 400    | nothing           |
| an order whose orderer the server lacks                | a diagnosis                  | 400    | nothing           |
| a number over the limit, under a visit, as an instant  | a diagnosis and a test order | 400    | nothing           |
| a diagnosis with no rank                               | a test order                 | 500    | nothing           |

**The third cause section 17 names is not a refusal.** A coded answer that is not one of the
concept's answers was **taken** (201, 80 of 80), alone and with a diagnosis, an order or both.

## Item 3: an ordinary 400 on an edit with orders

Held: a numbers group and a test order. "First of two" sends the unchanged answers again by
identity, with no date.

| Rows          | The edit (it strikes the held order and adds one) | Causes tried                                             | Refused | Kept                                |
| ------------- | ------------------------------------------------- | -------------------------------------------------------- | ------- | ----------------------------------- |
| 3-1, 3-4, 3-7 | answers only                                      | number over limit; concept lacking; ordered test lacking | 20 each | **held order struck**               |
| 3-2, 3-5, 3-8 | first of two                                      | the same three                                           | 20 each | **held order struck**               |
| 3-3, 3-6, 3-9 | one request with the date                         | the same three                                           | 20 each | **held order struck, date changed** |
| 3-10          | first of two, a diagnosis replaced too            | number over limit                                        | 20      | **held order struck**               |
| 3-11          | the same with the date                            | number over limit                                        | 20      | **held order struck, date changed** |

One thing at a time, all refused for the number over the limit, 20 each:

| Row  | The edit                              | Kept             |
| ---- | ------------------------------------- | ---------------- |
| 3-12 | strikes an order, adds none           | nothing          |
| 3-13 | adds an order, strikes none           | nothing          |
| 3-14 | strikes a diagnosis                   | nothing          |
| 3-15 | strikes an answer                     | nothing          |
| 3-16 | the date; strikes an order, adds none | nothing          |
| 3-17 | the date; adds an order, strikes none | **date changed** |
| 3-18 | the date; no order struck or added    | nothing          |

The control (3-control, the same edit with nothing wrong in it) was taken 20 of 20.

## Item 4: an own date set back

Held: three observations (a group member, a number, a text) with their own date on the
encounter's day, and two with none. The form's date was changed (alone, or after a first request
adding an answer), then a later edit set each own date back to the old day, the value unchanged.

| Row       | The date change      | Set back and kept | Still kept after another date change |
| --------- | -------------------- | ----------------- | ------------------------------------ |
| 4-alone   | the date alone       | 20 of 20          | 20 of 20                             |
| 4-answers | with an added answer | 20 of 20          | 20 of 20                             |

The observations with no date of their own moved with the form each time.

## Also seen, once, while choosing the causes

Not part of the rows above, one try each: a create whose diagnosis names a concept the server
lacks, or names no diagnosis at all, was answered **201** and holds a diagnosis row with no
diagnosis in it.

## Not tried

- The engine's screen, panel and `planEdit`; the site; which causes of a 400 the engine lets
  through.
- A second request (the date alone) refused, and an answer that never comes.
- Drug orders; more than one order struck or added; a new order for the same test as the one
  struck.
- Item 2 did not check the visits table, and did not try a coded answer that is not a concept at
  all.
- Item 3's rows other than the number over the limit, for the one-thing-at-a-time table.
