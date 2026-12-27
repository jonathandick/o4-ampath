// What the checks ask of `@o4/forms`, typed from words and not from its source: the interface that
// e2e/forms/support/forms.ts states, and what docs/one-engine/experiment-checks.md reads into the
// design for the second dialect (the mark, the report's `dialect`, the two tables).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { forms as stated, type FormModel, type FormReport } from '../../forms/support/forms.js';
import type { TableRow } from './measure.js';

export type Dialect = 'ampath' | 'o3';
interface DialectsApi {
  readForm(
    fileText: string,
    dictionary: unknown,
    options?: { dialect?: string },
  ): { model: FormModel | null; report: FormReport & { dialect?: Dialect } };
  KEY_TABLES?: Record<Dialect, readonly TableRow[]>;
  KEY_TABLE: readonly TableRow[];
}
export const forms = stated as unknown as DialectsApi;
export function tables(): Record<Dialect, readonly TableRow[]> {
  if (forms.KEY_TABLES === undefined) throw new Error('there is no KEY_TABLES: one table only');
  return forms.KEY_TABLES;
}

const pendingIds = new Set(
  (
    JSON.parse(readFileSync(path.join(import.meta.dirname, '..', 'pending.json'), 'utf8')) as {
      pending: { id: string }[];
    }
  ).pending.map((entry) => entry.id),
);
/** The tags of a check: @piece, and form-dialects-pending while its id is on the list. */
export const marks = (id: string): { tags: string[] } => ({
  tags: pendingIds.has(id) ? ['piece', 'form-dialects-pending'] : ['piece'],
});
