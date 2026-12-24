#!/usr/bin/env node
// node packages/forms-ui/scripts/bundle.mjs <the piece's src folder>
// Writes, into a site's thin O4 module, the two files its start file imports:
//   dist/forms-ui.js        the screen with the form core (packages/forms-ui, packages/forms)
//   data/dist/form-calls.js the data layer's calls for a form (packages/core/src/data)
// React and Carbon are left as imports, for the site's one build to supply. The site's build
// cannot compile these packages from source itself: their files import each other as './x.js'
// where the file is './x.ts', which that build has no rule for (section 16, item 11).
import path from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import { build } from 'vite';

const [out] = process.argv.slice(2);
if (!out) {
  process.stderr.write(
    "usage: node packages/forms-ui/scripts/bundle.mjs <the piece's src folder>\n",
  );
  process.exit(64);
}
const repo = fileURLToPath(new URL('../../..', import.meta.url));
const one = (entry, dir, name) =>
  build({
    configFile: false,
    root: repo,
    logLevel: 'warn',
    build: {
      lib: { entry: path.join(repo, entry), formats: ['es'], fileName: () => name },
      outDir: path.resolve(out, dir),
      emptyOutDir: true,
      minify: false,
      sourcemap: false,
      rollupOptions: { external: [/^react($|\/)/, /^@carbon\/react($|\/)/] },
    },
  });
await one('packages/forms-ui/src/index.ts', 'dist', 'forms-ui.js');
await one('packages/core/src/data/form-needs.ts', 'data/dist', 'form-calls.js');
