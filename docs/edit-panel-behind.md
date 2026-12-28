# The edit panel that opens behind the page: found, not cured

28 December 2026, on `e9d1495`, on the Docker test backend with made-up patients, in Chromium at
1440 by 1000.

**The fault.** A form opened with "Edit this encounter" is on the page, in the state `editOpen`, but its
window is 0 wide. Its "Save" sits far outside the browser window. "Clinical forms" does not bring it
back. Loading the page again does.

**It does not take a save.** It happens whenever the window of "Clinical forms" is still open, shown or
not, and a form is then edited from "All encounters". Opening the list of forms and choosing nothing is
enough. A new form saved is one way to get there, because the save closes the form and leaves the list
open. With the list never opened since the page was loaded, the edit opens in front.

## The cause, in O3's own code

`@openmrs/esm-styleguide` 11.0.0, `src/workspaces2/workspace2.ts`, `launchWorkspace2`.

1. It asks whether the window is open by asking whether **the workspace** is open
   (`getOpenedWindowIndexByWorkspace`, in `@openmrs/esm-extensions`, `src/workspaces2.ts`). The window of
   the forms list is open and the form's workspace is not, so it answers no.
2. It then adds a **second window of the same name**, `patient-chart-clinical-forms`.
3. `ActiveWorkspaceWindow` calls a window hidden when its place, looked up by name, is not the last. Both
   windows of that name find the first one's place, so **both are hidden**. The rail's button only
   swaps their order.

Seen in the workspace store on the running site: after "Edit this encounter", two entries named
`patient-chart-clinical-forms`, the first holding the list and the second the form.

Nothing of this repository takes part: the edit is started by `@openmrs/esm-patient-chart-app`, and
the window is drawn and hidden by the framework. This repository's form is only what is inside it.

## Can this repository avoid it on its own side?

**Not properly.** The form's panel is handed only "close me" (`closeWorkspace`,
`closeWorkspaceWithSavedChanges`), which closes the form and leaves the list. It could not close the list
through what it is handed, and doing so would cure only the way through a save. The other ways in would be
to change the framework's store from outside, or to patch the package. Neither was done.

## What would cure it

The pre-release `11.0.1-pre.6416` of both packages looks the window up by its name
(`getOpenedWindowIndexByWindowName`). That was read in the published packages, **not tried**. The latest
release on 28 December is still 11.0.0, which `site/package.json` pins. To move the pin, now to the
pre-release or later to a release, is a choice not made here.

Until then: load the page again. Reading the code, closing the "Clinical forms" window before editing
should also avoid it; that was not tried.

## The check, kept beside this page

`docs/edit-panel-behind.spec.ts` is the scenario written for the cure. It saves a new form, opens it
again with no reload, asks that "Save" is in front and inside the window, and sends a change. **It is
red today** ("under something else"), so it is not among the checks. With the cure, move it to
`checks/scenarios/09b-edit-just-after-saving.spec.ts`; its imports are written for that place. It was
never seen green, so its last steps, which send the change, have not run.
