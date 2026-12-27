# The build of a date with a time: a running note

**Done**

- State: a `datetime` answer is held as `YYYY-MM-DDTHH:MM`; anything that is no moment is refused,
  a day or a time alone among them.
- Plan, edit, comparison, reading back: sent as `YYYY-MM-DDTHH:MM:00` with no zone, compared and
  read back by the clock digits, as a time of day is (`s9-Fc-zones`).
- Screen: a day box and a time box (the screen's `TextInput`, as for a date and a time of day).
- Where the server says the concept holds a date only, the save is refused and names the
  question.
- `time-kept` and `time-malformed` off the pending list.
- Rules read the day of such a value, as before.

**The three forms**

| Form                         | The time                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| Pre operation checklist v1.0 | Kept for all three questions                                                             |
| Maternity admission v1.2     | Kept for `referralArrivalTime`. `romDateTime` is on a date-only concept: refused by name |
| CWC follow up v1.1           | Not tried: the form is held for another reason. Its concept holds a date only            |

The two that open were tried at the core only: each question given a moment, the plan, the plan
read back as a held encounter, the comparison, and the same with the server saying "Date". A
made-up form was tried once in a browser: entered, refused at `25:00`, saved and read back by the
page's made-up calls, axe clean.

**Not tried**

- A save on a real server: that the backend takes `YYYY-MM-DDTHH:MM:00` with no zone and gives
  the same digits back is not shown.
- Opening a saved moment to edit on the screen (at the core only).
- The three forms in a browser.

**Not decided by the page, left open**

- A date with a time on a concept that holds a date only. Refused by name for now. It keeps
  maternity admission v1.2 from being saved once its membranes question is answered.
- An encounter's own date drawn as `datetime` (no form file has one): as before, a day.
- A rule's own result on a `datetime` question (no form file has one) is a day and is not asked
  for a time.
- The form checker still judges such a question as a date, so it does not report the date-only
  concepts above.

**Pending checks this turns green, left on the list** (they are the hold's): `time-hold`,
`time-plan-never-silent`, `time-edit-never-silent`, `sweep-pre-operation-checklist-…`,
`sweep-maternity-admission-…`. `in-plan-pre-operation-checklist-…` stays red: it asks for the
planned text exactly as given, and `:00` is added.
