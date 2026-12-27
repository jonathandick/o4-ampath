# The template: a document for asking for a form

Made at step F1 of the plan in [the form-building design](../../../design/form-building.md). The
three sheets are the design's, with one line and two columns added at this step; each addition is
marked "[added at F1]" and the reason is in [this step's page](../README.md). The guide is in
[README.md](README.md). The same three sheets are beside this page as CSV files, which open in a
spreadsheet program. The example rows are made up; delete them.

## Sheet 1. About this form

`sheet-1-about-this-form.csv`

| Line                                                                                       | Your answer |
| ------------------------------------------------------------------------------------------ | ----------- |
| Name of the form                                                                           |             |
| New, or a change to a form in use? If a change, to which form?                             |             |
| Who fills it, and at what kind of visit                                                    |             |
| Why it is wanted, in a sentence                                                            |             |
| Reports or registers this form must serve, as far as you know (or "none that I know")      |             |
| Who to ask (a role is enough)                                                              |             |
| Anything that is true of many questions (say it once here, not on every row) [added at F1] |             |

## Sheet 2. The questions, one row each

`sheet-2-the-questions.csv`

| Row                  | Section       | The question, as the person filling the form reads it | Kind of answer                   | Choices, in order | Must be answered? | Shown when        | Who uses this answer                                                  | Same as on another form?               | Guidance shown with the question [added at F1] | Anything else about this question [added at F1]                         |
| -------------------- | ------------- | ----------------------------------------------------- | -------------------------------- | ----------------- | ----------------- | ----------------- | --------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| (example, made up) 1 | Today's visit | Weight                                                | A number, in kilograms, 1 to 250 |                   | Yes               | Always            | The clinician at the next visit; the clinic's monthly count of visits | I don't know                           | Weigh without shoes                            | Warn, but allow, if it is more than 10 kg different from the last visit |
| (example, made up) 2 | Today's visit | Is the patient coughing?                              | One choice                       | Yes; No           | Yes               | Always            | I don't know                                                          | The TB screen on the return visit form |                                                |                                                                         |
| (example, made up) 3 | Today's visit | For how many weeks?                                   | A number, whole weeks, 1 to 52   |                   | Yes, when shown   | When row 2 is Yes | The TB clinic                                                         |                                        |                                                |                                                                         |
| 1                    |               |                                                       |                                  |                   |                   |                   |                                                                       |                                        |                                                |                                                                         |
| 2                    |               |                                                       |                                  |                   |                   |                   |                                                                       |                                        |                                                |                                                                         |
| 3                    |               |                                                       |                                  |                   |                   |                   |                                                                       |                                        |                                                |                                                                         |

Add as many rows as the form has questions.

## Sheet 3. For a change to a form in use only: what changes

`sheet-3-what-changes.csv`

| Row                  | New, changed or removed | Why                                                    |
| -------------------- | ----------------------- | ------------------------------------------------------ |
| (example, made up) 3 | New                     | So the TB clinic can see how long the cough has lasted |
| all others           | As they are             |                                                        |
|                      |                         |                                                        |

Rows not mentioned stay as they are.
