# The build of the holder: a running note

**Done**

- Reader: an entry with a label and questions and no id, `type` or `questionOptions` is read as a
  holder (AMPATH's dialect only). Its questions stand where it stands, so the plan, the state and
  the edit take them as loose questions. The report says so, one line for each holder (cause P3).
- Screen: the holder's label is a heading above its questions, drawn while one of them is shown.
- Form checker: a holder is no longer a question with no id or kind. It is a warning at the
  holder's own place in the file.
- The six `holder-*` pending entries are off their lists.

**Read narrowly**

- An entry of that shape with any other key, such as `hide`, is not read as a holder and holds the
  form as before. No file has one. `isExpanded` is allowed and does nothing.

**Still to run:** the suites in full.
