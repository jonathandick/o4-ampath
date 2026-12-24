/* global URL */
// Shared by the commands: lets the package's sources, which import each other as './x.js'
// (TypeScript's NodeNext way), run from source, where that file is './x.ts'.
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith('.') &&
      specifier.endsWith('.js') &&
      /\/packages\/(forms|clinical)\/src\//.test(context.parentURL ?? '')
    ) {
      return next(specifier.slice(0, -3) + '.ts', context);
    }
    return next(specifier, context);
  },
});

export const forms = await import(fileURLToPath(new URL('../src/index.ts', import.meta.url)));
