// Why a form does not open here, in plain words. Used when the site is built, by the form
// module's panel and by the "What this is" page, so the two say the same thing.
//
// Two reasons only: the forms engine refuses the form (the engine's own cause, in plain words),
// or this test server does not have concepts the form uses (site/forms-here.json, counted by
// test-backend/count.mjs). No name, id or rule of a form is put into a sentence.
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');

/** The engine's causes (the codes of its report) as a person can read them. */
const CAUSES = {
  H1: 'the form has a setting that the forms engine does not read yet',
  H2: 'the form has a kind of question that the forms engine does not have',
  H3: 'one of the rules in the form is written so that it cannot be read',
  H4: 'one of the rules in the form does something that a rule may not do',
  H5: 'one of the rules in the form compares things in a way the engine does not accept',
  H7: 'one of the questions in the form is hidden by its own answer',
  H8: 'two of its questions share one name, and the engine does not guess between them',
  H9: 'one of its questions offers a choice from a list that the form does not give',
  H11: 'the form calls for a smaller form that is not public',
};

/** The engine's reasons for refusing each file it refuses, asked of the engine itself. */
async function engineCauses(files) {
  const { forms } = await import(new URL('foundation/packages/forms/bin/_load.mjs', root).href);
  const dictionary = JSON.parse(read('foundation/harness/forms-dictionary/ampath-dictionary.json'));
  const out = new Map();
  for (const file of files) {
    const { report } = forms.readForm(read(`forms/files/${file}`), dictionary);
    if (report.state !== 'held') continue;
    out.set(
      file,
      [...new Set(report.held.map((h) => h.cause))].map((cause) => {
        const words = CAUSES[cause];
        if (!words) throw new Error(`site/why.mjs has no plain words for the engine's cause ${cause}`);
        return words;
      }),
    );
  }
  return out;
}

/** forms-here.json, each form with `reasons`: the sentences for a form that does not open here. */
export async function formsHere() {
  const here = JSON.parse(read('site/forms-here.json'));
  const causes = await engineCauses(here.forms.map((f) => f.file));
  const forms = here.forms.map((form) => {
    if (form.engineOpens === causes.has(form.file))
      throw new Error(
        `site/forms-here.json and the forms engine disagree about "${form.file}": run test-backend/count.mjs --write`,
      );
    const concepts = `This test server does not have ${String(form.conceptsMissing)} of the concepts the form uses`;
    let reasons = [];
    if (!form.engineOpens)
      reasons = [
        `The forms engine refuses this form: ${causes.get(form.file).join('; ')}.`,
        ...(form.conceptsMissing > 0 ? [`${concepts} either.`] : []),
      ];
    else if (!form.opensHere) reasons = [`${concepts}, so its questions could not be saved.`];
    return { ...form, reasons };
  });
  return { totals: here.totals, forms };
}
