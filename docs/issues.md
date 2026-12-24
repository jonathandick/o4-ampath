# Raising an issue

An issue is how a fault, an open question or a wish is kept until somebody deals with it. Use
GitHub's "New issue" button and pick one of the three forms. The pages are public: write nothing
about a real patient and no person's name.

## The three kinds

| Kind            | When                                                             | Label         |
| --------------- | ---------------------------------------------------------------- | ------------- |
| Bug             | Something does not work as it should                             | `bug`         |
| Open question   | Something has to be decided before work can go on, or go on well | `question`    |
| Feature request | Something that is not there yet and should be                    | `enhancement` |

## The other labels

The form puts on the first label. Whoever files or sorts the issue adds the others.

| Label               | Meaning                                                          |
| ------------------- | ---------------------------------------------------------------- |
| `duplicate`         | Already raised elsewhere; say where, and close it                |
| `wontfix`           | Decided against; say why, and close it                           |
| `area:forms-engine` | The engine that draws, checks and saves forms                    |
| `area:form-file`    | A form's file, or the record that points to it                   |
| `area:distribution` | The site, its settings and pages, the commands, the test backend |
| `area:checks`       | The checks and the guard                                         |
| `for-form-owner`    | A fault in a form's own file, which the form's owner must mend   |

The four `area:` labels and `for-form-owner` are not GitHub's own. The repository's owner or the
coordinating session creates them. Until then, leave them off and name the area in the text.

## Keeping the issues few

- **Search first**, open and closed. If it is there, add a comment only if you bring a new fact.
- **One issue for each cause, not for each symptom.** A faulty concept that stops five forms is
  one issue that names the five.
- **A working agent session does not open issues.** It lists what it found in its report. Only
  the coordinating session files them, with the repeats taken out, at most once in a sprint or a
  release. A person may raise an issue at any time.
- **A fault in a form's design is mended in the form's file, by its owner.** File it as
  `for-form-owner`. It is never worked round in the entry engine. The files in `forms/files/`
  are not edited here (`forms/SOURCE.md`).
