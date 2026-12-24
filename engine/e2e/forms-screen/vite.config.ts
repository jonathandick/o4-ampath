// Serves e2e/forms-screen/page/ for the screen's checks (npm run check:forms-screen). Vite is the
// app's own bundler; it compiles the screen and the core from source.
import path from 'node:path';
import { defineConfig } from 'vite';

const repoRoot = path.resolve(import.meta.dirname, '../..');

export default defineConfig({
  root: path.join(import.meta.dirname, 'page'),
  logLevel: 'warn',
  server: { fs: { allow: [repoRoot] } },
  json: { stringify: true },
});
