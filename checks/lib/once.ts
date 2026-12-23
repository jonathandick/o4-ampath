// Something done once in a run, and its outcome kept in checks/.run/ (cleared when a run begins):
// after a red check the runner starts a fresh process, which must not save a second form, nor wait
// again for a page that was not there. A failure is kept too, and is the same failure for all.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RUN_FOLDER } from './repo.ts';

export async function once<T>(name: string, work: () => Promise<T>): Promise<T> {
  const file = path.join(RUN_FOLDER, `once-${name}.json`);
  if (existsSync(file)) {
    const kept = JSON.parse(readFileSync(file, 'utf8')) as { value?: T; error?: string };
    if (kept.error !== undefined) throw new Error(kept.error);
    return kept.value as T;
  }
  const keep = (what: object): void => {
    mkdirSync(RUN_FOLDER, { recursive: true });
    writeFileSync(file, JSON.stringify(what, null, 2));
  };
  try {
    const value = await work();
    keep({ value });
    return value;
  } catch (e) {
    keep({ error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}
