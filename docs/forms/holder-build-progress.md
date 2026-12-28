# The build of the holder: a running note

**Done**

- Reader: an entry with a label and questions and no id, `type` or `questionOptions` is read as a
  holder (AMPATH's dialect only). Its questions stand where it stands, so the plan, the state and
  the edit take them as loose questions. The report says so, one line for each holder (cause P3).
- Screen: the holder's label is a heading above its questions, drawn while one of them is shown.
- Form checker: a holder is no longer a question with no id or kind. It is a warning at the
  holder's own place in the file, on the shelf the rulings give every other P3 sentence (D).
- The six `holder-*` pending entries are off their lists.

**Read narrowly**

- An entry of that shape with any other key, such as `hide`, is not read as a holder and holds the
  form as before. No file has one. `isExpanded` is allowed and does nothing.

**Checks**

- `fc5-telecare` and `fc18-right-question` (form checker) asked that telecare's three holders be
  certain faults (no id; cause H2). By the project owner's decision of 28 December 2026 they now ask
  for one warning (P3, shelf D) with a place for each holder, and for no fault. No other check changed.
- `s5-4f-date-rules-of-open-forms` (core): red before this work and expected by the harness.

**The figures**, kept anew (`npm run figures`); each change is the holder's reading

- Forms that open 91 to 93, in use 61 to 62: Ebola screening v1.0 and post exposure prophylaxis
  follow up v1.0.
- Certain faults 737 to 726: five of no id and six of no kind, for the six holders of three files,
  are gone. Warnings 732 to 735: one for each of the three files, six places in all.

**What now opens in `engine/`**

- Ebola screening v1.0 and post exposure prophylaxis follow up v1.0.
- Telecare v1.4 with the site's correction. As AMPATH wrote it, it is held for H9 alone.
- The walk that answers question by question loses nothing in the three (at the core; no server,
  no browser).

**Telecare's holders in a made-up save plan** (corrected file, a made-up woman, not pregnant)

- Loose observations: `pregnant`, `onFamilyPlanning`, `motherBreastFeeding`,
  `childBreastFeeding`, `plannedFollowUp`.
- One group, "Family planning, detailed", with `fpMethod` and `otherfp` as its members.
- Nothing for any of the three holders.

**Seen in passing, not traced**

- Telecare's "Child breastfeeding?" is shown and required for a woman of 34, though its hide rule
  ends `|| age > 3`. The same short rule hides alike inside and outside a holder.

**Not tried**

- A save on a server. The browser suite, the backend suite and the count.
- Telecare on the screen.
