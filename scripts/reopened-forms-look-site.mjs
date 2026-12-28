// Puts five forms on the engine's test site for one look in a browser, and takes them off again.
// It changes files under engine/sites/forms-checks/o4-form for the length of the look only:
// run `node scripts/reopened-forms-look-site.mjs restore` afterwards. Made-up data only.
//
//   node scripts/reopened-forms-look-site.mjs prepare    then, in engine/: npm run forms-checks:build
//   node scripts/reopened-forms-look-site.mjs restore
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

export const FORMS = [
  ["anc-initial", "poc anc initial visit form v1.0", "F", "1998-03-14"],
  ["anc-return", "poc anc return visit form v1.0", "F", "1996-07-02"],
  ["pnc-initial", "poc pnc initial visit form v1.0", "F", "1999-11-20"],
  ["pnc-return", "poc pnc return visit form v1.1", "F", "1995-05-09"],
  [
    "paed-return",
    "poc pediatric return encounter form v2.1",
    "M",
    "2019-04-18",
  ],
].map(([key, file, gender, birthdate], i) => ({
  key,
  file,
  gender,
  birthdate,
  record: `5a3b1e00-0000-4000-8000-00000000090${i + 1}`,
  title: `Look ${key} (made up)`,
}));

const top = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const piece = path.join(top, "engine/sites/forms-checks/o4-form");

function prepare() {
  const mapFile = path.join(piece, "forms/forms.json");
  const map = JSON.parse(readFileSync(mapFile, "utf8"));
  let start = readFileSync(path.join(piece, "src/index.js"), "utf8");
  for (const form of FORMS) {
    const name = `look-${form.key}.json`;
    copyFileSync(
      path.join(top, "forms/files", `${form.file}.json`),
      path.join(piece, "forms", name),
    );
    map.forms[form.record] = name;
    const variable = form.key.replace(/-(\w)/g, (_, c) => c.toUpperCase());
    start = start
      .replace(
        "import corrections ",
        `import ${variable} from '../forms/${name}';\nimport corrections `,
      )
      .replace(
        "const texts = {",
        `const texts = {\n  '${name}': JSON.stringify(${variable}),`,
      );
  }
  writeFileSync(mapFile, `${JSON.stringify(map, null, 2)}\n`);
  writeFileSync(path.join(piece, "src/index.js"), start);
}

function restore() {
  for (const form of FORMS)
    rmSync(path.join(piece, "forms", `look-${form.key}.json`), { force: true });
  execFileSync(
    "git",
    ["checkout", "--", `${piece}/forms/forms.json`, `${piece}/src/index.js`],
    {
      cwd: top,
    },
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "prepare") prepare();
  else if (process.argv[2] === "restore") restore();
  else {
    process.stderr.write(
      "usage: node scripts/reopened-forms-look-site.mjs prepare|restore\n",
    );
    process.exit(64);
  }
}
