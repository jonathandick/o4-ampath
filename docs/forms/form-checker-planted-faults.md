# Faults planted in the form checker for rulings E3, E4 and E5

Status: **planted on 28 Dec 2026, on `main` 7f8dedb, by a session that built none of it.** E3, E4 and E5 are rulings of `specs/form-checker-rulings.md`, fifth sitting. No code of the tool was changed, and no check that was there before was edited. The faults of the earlier sitting are in `docs/form-checker/planted-faults-batch-2.md`.

## In short

- **No check held E3, E4 or E5.** The fifth sitting said that none of them had a check yet, and none was written when they were built. The nearest checks are `fc22-…` (`server.check.ts`) and `fc18-cannot-tell` (`planted-batch-2.check.ts`), and they stay green with nearly every fault below.
- **14 faults planted: 1 caught and 13 slipped** through the 106 checks as they stood. The one caught is E5c.
- **7 checks added; with them all 14 are caught.** They are green on the code as built: the tool does what the three rulings say.
- **One part of E3 has no check:** the `not judged` note for a rule's concept that cannot be read out. No form was found that brings it about (see the end).

## What each ruling promises

| Ruling | In one line                                                                                                                                                                                                                                               | Checks before                                      | Checks now                                                |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| E3     | With `--server`, a concept that only a rule names is asked for too, and one the server lacks is a fault against the server                                                                                                                                | None                                               | `fc22-rule-asked`, `fc22-rule-lacked`                     |
| E4     | (a) A server that has none of two or more concepts asked for ends the run with 1, no report, and a line that says so; with one concept the report is made. (b) With `--server` nothing speaks of a dictionary's age; with a dictionary file alone it does | None                                               | (a) `fc22-none-held`, `fc22-some-held`; (b) `fc22-no-age` |
| E5     | Where a fault cannot be put at one of several questions that have no id, it says "with no id", not "with this id"                                                                                                                                         | None for "no id"; `fc18-cannot-tell` for "this id" | `fc18-no-id`, `fc18-no-id-listed`                         |

## The faults and what caught them

"Before" is the 106 checks as they stood. The 69 quick ones ran with each fault alone. The 37 slow ones (`every-form.check.ts`, `later-kinds.check.ts`) ran with E4c, E4d, E4f, E5a, E5b and E5c alone, and with the others in two groups (E3a, E3c, E3e, E4a, E4e; and E3b, E3d, E4b): they never give the tool a server, and those faults are in what only `--server` reaches. "Now" is the added file, `engine/e2e/form-checker/checks/planted-server.check.ts`.

| Fault | What is broken                                                                                       | Before                                                    | Now                                   |
| ----- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------- |
| E3a   | A concept that only a rule names is not asked for                                                    | **Slipped**                                               | `fc22-rule-asked`, `fc22-rule-lacked` |
| E3b   | Of a lookup inside a group, the group is asked for and the concept inside it is not                  | **Slipped**                                               | `fc22-rule-asked`, `fc22-rule-lacked` |
| E3c   | It is asked for, and one the server lacks is still only counted in the note                          | **Slipped**                                               | `fc22-rule-lacked`                    |
| E3d   | One the server lacks is said to be lacked by the dictionary file                                     | **Slipped**                                               | `fc22-rule-lacked`                    |
| E3e   | With a dictionary file as well, a concept the server lacks and the file has is passed over           | **Slipped**                                               | `fc22-rule-lacked`                    |
| E4a   | A server that has none of the concepts gives a report in which every concept is missing, exit code 0 | **Slipped**                                               | `fc22-none-held`                      |
| E4b   | One concept asked for and lacked ends the run                                                        | **Slipped**                                               | `fc22-some-held`                      |
| E4c   | The run ends from three concepts asked for, not from two                                             | **Slipped**                                               | `fc22-none-held`                      |
| E4d   | The line says neither how many were asked for nor that the address may be wrong                      | **Slipped**                                               | `fc22-none-held`                      |
| E4e   | With `--server`, the mending speaks of the dictionary's age                                          | **Slipped**                                               | `fc22-no-age`                         |
| E4f   | With a dictionary file and no server, the sentence on its age is gone too                            | **Slipped**                                               | `fc22-no-age`                         |
| E5a   | "with this id" is said of questions that have none                                                   | **Slipped**                                               | `fc18-no-id`, `fc18-no-id-listed`     |
| E5b   | The same, in the longer sentence alone ("One of the 2 listed, of the 3 …")                           | **Slipped**                                               | `fc18-no-id-listed`                   |
| E5c   | "with no id" is said of questions that share an id                                                   | Caught by `fc18-cannot-tell`, `fc18-cannot-tell-own-kind` | `fc18-no-id`, `fc18-no-id-listed`     |

What the red checks said, the first line that tells it:

- **E3a, E3b:** `fc22-rule-asked`: the list of concepts the server was asked for is short, by all four of them (E3a) or by the one inside the group (E3b).
- **E3a, E3b, E3c, E3e:** `fc22-rule-lacked`: `one was expected, there are 0`, of the fault on the lacked concept.
- **E3d:** `fc22-rule-lacked`: `expected 'The rule asks for the last visit's v…' to contain 'the server does not have'`.
- **E4a, E4c:** `fc22-none-held`: `expected [ +0, …(1) ] to deeply equal [ 1, '' ]`: exit code 0 and a report.
- **E4b:** `fc22-some-held`: `expected [ 1, …(1) ] to deeply equal [ +0, '' ]`: exit code 1 and no report.
- **E4d:** `fc22-none-held`: `expected 'Form check could not run: the server …' to match /none of the 2 concepts/`.
- **E4e:** `fc22-no-age`: `expected 'The form asks for a number. Read agai…' not to match /since the dictionary|dictionary was m…/`.
- **E4f:** `fc22-no-age`: `expected 'Draw the question as a list of four a…' to match` the same words.
- **E5a:** `fc18-no-id`: wanted "One of the 2 questions with no id in this section", found "One of the 2 questions with this id in this section"; `fc18-no-id-listed` the same of the longer sentence.
- **E5b:** `fc18-no-id-listed`: wanted "One of the 2 listed, of the 3 questions with no id in this section", found "… with this id in this section".
- **E5c:** `fc18-no-id` and `fc18-no-id-listed`: the two turned round.

## Each fault exactly

All in `engine/packages/forms/`. Each is kept as a patch of the same name in `engine/harness/fixtures/form-checker-batch-2-faults/`.

**E3a**, `src/check/check.ts`, line 862:

```diff
-  let held = report.held;
+  let held: typeof report.held = [];
```

**E3b**, `src/check/check.ts`, line 873:

```diff
-    held = readForm(fileText, { concepts: Object.fromEntries(found) }).report.held;
+    held = [];
```

**E3c**, `src/check/check.ts`, line 1080:

```diff
-    if (lookedUp !== undefined && !askedFor.has(lookedUp.toLowerCase())) {
+    if (lookedUp !== undefined) {
```

**E3d**, `src/check/check.ts`, line 1225:

```diff
-            'which the server does not have',
+            'which the dictionary file does not have',
```

**E3e**, `bin/check-form.mjs`, line 136:

```diff
-      ...Object.entries(dictionary.concepts).filter(([id]) => !askedHere.has(id.toLowerCase())),
+      ...Object.entries(dictionary.concepts).filter(
+        ([id]) => !askedHere.has(id.toLowerCase()) || !held.has(id.toLowerCase()),
+      ),
```

**E4a**, `bin/_ask-server.mjs`, line 132:

```diff
-    if (asked >= 2 && held.size === 0)
+    if (concepts.length === 0 && held.size === 0 && asked > 0)
```

**E4b**, `bin/_ask-server.mjs`, line 132:

```diff
-    if (asked >= 2 && held.size === 0)
+    if (asked >= 1 && held.size === 0)
```

**E4c**, `bin/_ask-server.mjs`, line 132:

```diff
-    if (asked >= 2 && held.size === 0)
+    if (asked > 2 && held.size === 0)
```

**E4d**, `bin/_ask-server.mjs`, line 134:

```diff
-        `the server at ${address} has none of the ${String(asked)} concepts asked for; the address may not be the backend's root.`,
+        `the server at ${address} could not be used.`,
```

**E4e**, `src/check/check.ts`, line 1021 to 1023:

```diff
-    serverName === undefined
-      ? ' If the concept has changed since the dictionary was made, the form may be right.'
-      : '';
+    ' If the concept has changed since the dictionary was made, the form may be right.';
```

**E4f**, `src/check/check.ts`, line 1022:

```diff
-      ? ' If the concept has changed since the dictionary was made, the form may be right.'
+      ? ''
```

**E5a**, `src/check/check.ts`, line 441:

```diff
-      const noId = finding.where.question === '';
+      const noId = finding.where.question === undefined;
```

**E5b**, `src/check/check.ts`, line 453:

```diff
-  const of = listed === alike ? `the ${which}` : `the ${String(listed)} listed, of the ${which}`;
+  const of =
+    listed === alike
+      ? `the ${which}`
+      : `the ${String(listed)} listed, of the ${which.replace('with no id', 'with this id')}`;
```

**E5c**, `src/check/check.ts`, line 441:

```diff
-      const noId = finding.where.question === '';
+      const noId = finding.where.question !== undefined;
```

## Planting them again

From `engine/`:

```sh
harness/plant-form-checker-fault.sh E3a                              # against the whole of check:form-checker
PLANT_FILES=planted-server harness/plant-form-checker-fault.sh E3a   # the added checks alone, in seconds
```

The script puts the patch in, runs the checks, takes it out again whatever happens, and names the checks that went red.

**26 of the 50 patches of the earlier sitting no longer apply** to the code as it is now: 1, 1a, 1b, 3, 4d, 6, 7, 8, 11, 11a, 13, 14, 16, 17, 19, 20, 21, 22, 23, 25, 26, 27, 29, 34, 35 and 36. The script says so and does not run them, so `all` ends with exit code 2. They were left as they are.

## What is not covered

- **The note of E3.** The ruling keeps a `not judged` note for a rule's concept that cannot be read out. As built, the command reads the concepts out by the same sentence of the reader's that the note is made from, until nothing new is named, so no form was found that leaves one over. Were the note lost, no check would see it. `fc22-rule-lacked` holds the other half: where all can be read out, there is no such note.
- **A real server.** All of it is against the stand-in server of `support/server.ts`.
