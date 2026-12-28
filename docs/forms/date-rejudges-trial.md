# A changed date and the numbers inside groups: the trial of section 20

The brief is section 20 of `nested-groups-finding.md` (on the branch `date-rejudges-ruling`), its
part "Trial needed". Nothing was built and no check was edited.

## Verdicts

| Item | Question | Verdict |
| ---- | -------- | ------- |
| 1 | An interpretation mark sent with a member | **Overwritten**, every time: on a new member and a held one, alone, beside the date, and sent afterwards |
| 2 | The group's own date moved first | **Members judged again at that first request.** The form's date afterwards changes no mark |
| 3 | The place changed alone | **As the date:** the group is remade and its members judged by today's age |
| 4 | A value outside today's absolute limits | **Refused (400)** in a group and outside one; the record is unchanged |
| 5 | A member added, one struck, date unchanged | **The others keep their row, range and mark** |
| 6 | The remade member and the struck one | **It points back; the struck one keeps the visit's range and mark** (after one change) |

**Do items 1 or 2 show any way to change a date without numbers in groups being judged again?
No.** A sent mark does not stay, so it cannot mend one either. Moving the group's date, or each
member's date first, only brings the judging forward or leaves it to the form's date.

## Found beside the brief: a worse fault, which needs an architect before anything else

**A request that changes the date or place and also names a member of a group damages the
record.** It is answered 200. The group is struck out and remade, and:

- each member **named** is made anew, and **the old one stays live under the struck group**: two
  unvoided observations of one reading;
- each member **not named** is struck out and **not made anew**: the reading is gone from the form.

The encounter as REST reads it does not list the leftover ones. The patient's observations
(`GET /obs?patient=`) do list them, and the database holds them unvoided, so a chart or a report
that reads observations would count the reading twice, one with the old mark.

This is what `planEdit` and `editEncounter` on main send when an answer is changed, added or
struck together with the date or place (way (b): every kept member named by identity and value,
in the one request), and also when only the date changes on a form where an answer has its own
date. Rows 1k to 1n send those shapes by hand: **the fault came in every try that was taken**.
The screen itself was not driven, so that the screen on main does this is read from the source
and the request's shape, not seen.

The date sent **alone** does not do it (row 6), nor does a member named with the date unchanged
(rows 1c, 5a to 5c). So the two requests of section 19, with the date last and alone, avoid it.

| Row | In the one request, beside the new date or place | Live under the struck group | Readings lost | Of 10 |
| --- | ------------------------------------------------ | --------------------------- | ------------- | ----- |
| 1e | one member, with a mark | 1 | 1 | 10 |
| 1h | one member, its own value | 1 | 1 | 10 |
| 1i | both members, own values | 2 | 0 | 10 |
| 1j | the place, one member | 1 | 1 | 10 |
| 1k | both members, one value changed (main's shape) | 2 | 0 | 10 |
| 1l | both members and a new one (main's shape) | 2 | 0 | 7; **3 answered 500** "possible non-threadsafe access to session", nothing kept |
| 1m | one member struck, one resent | 1 | 0 | 10 |
| 1n | the same, struck at the top level (main's shape) | 1 | 0 | 10 |

## How it was tried

Plain REST calls in the kept script `date-rejudges-trial.mjs`, on the engine's Docker test
backend (`engine/openmrs/docker-compose.yml`, reset by `engine/harness/reset.sh`): **openmrs-core
2.8.10** (build a7f631), REST module 3.6.0. Made-up patients only, a new one each try, the
database's rows read before and after each request.

```sh
cd engine && harness/reset.sh && cd .. && node docs/forms/date-rejudges-trial.mjs 10
```

A child's form dated 200 days ago, the child 5 when it was saved; the birth date then moved so the
child is 6 today. The form holds a group of two pulses (113 and 80) and a pulse outside it (113).
By the ranges held, 113 is NORMAL at 5 (81 to 117) and HIGH at 6 (74 to 111); 80 is LOW at 5 and
NORMAL at 6. The corrected date is one day later. Every row gave one outcome 10 times of 10,
except 1l.

For item 4 the test dictionary has no concept whose absolute limits differ by age. The script
makes one (0 to 200 under 6, 0 to 150 from 6) and writes its two reference ranges into the
database, since REST cannot set them. That is the one thing not done by REST.

## Item by item

**1. A mark sent.** New member, value 113, with `interpretation` NORMAL (1a) or CRITICALLY_LOW
(1b): held as HIGH. Held member, CRITICALLY_LOW alone, by the form (1c) or to `/obs/{uuid}`
(1d): the member is struck and remade, its mark NORMAL again by its own range. With the date
(1e): HIGH (and the fault above). The old NORMAL sent to the remade member after the date had
changed (1f by the form, 1g to the observation): remade once more, still HIGH.

**2. The group's date first.** `POST /obs/{group}` with the new date (2a): group and both members
remade at once, members judged by today's age (113 to HIGH, 80 to NORMAL), though the members
keep the old date. The form's date then remakes everything again; no mark or range moves. Each
member's date moved first (2b): the member is remade and keeps range and mark, and the form's
date still remakes the group and judges both.

**3. The place alone.** As the date: marks 113 HIGH and 80 NORMAL, ranges of age 6. The pulse
outside the group is remade and keeps its range and mark.

**4. Outside today's limits.** 170, held within 0 to 200, today's limit 150. Date changed: in a
group (4a) 400 "A member of this obs group has an error"; outside a group on a form with a group
(4b) and with none (4c) 400 `error.value.outOfRange.high`. Place changed, in a group (4d): 400.
Nothing kept in any. Controls: 140 is taken and its range becomes 0 to 150 (4e); a new 170 today
is refused (4f). The refusal of a number **outside** any group was not in section 20's reading of
the fault: it keeps its range when taken, yet is still held against today's limits.

**5. Added and struck, date unchanged.** A member added (5a), struck (5b), both at once (5c): the
group and the other members are the same rows with the same range and mark. The added one is
judged by today's age.

**6. The way back.** On the date alone each live member is a new row whose `previousVersion` is
the held one, and the struck one keeps the range and mark of the visit. After **two** remakings
(2a) the row struck second carries today's range, and the visit's range is two steps back.

## Not tried

The screen or the engine's own code; groups inside groups and repeating rows; a date with a time
of day; a way that moves the group's and members' own dates inside the same request as the form's;
encounters already damaged in this way, and how to find or mend them; any core version but 2.8.10.
