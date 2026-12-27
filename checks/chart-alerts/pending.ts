// Which checks are on pending.json (what they check is not built yet), and a check's title.
import { json } from '../lib/repo.ts';

export interface Pending {
  id: string;
  needs: string;
}
export const pending = (json('checks/chart-alerts/pending.json') as { pending: Pending[] }).pending;
export const PENDING_TAG = '@chart-alerts-pending';
const ids = new Set(pending.map((e) => e.id));

/** `ca2-guard` is a check of scenario 2: its title, and its tags for checks/run.ts. */
export function named(id: `ca${number}-${string}`, words: string): [string, { tag: string[] }] {
  const scenario = /^ca(\d+)-/.exec(id)?.[1] ?? '0';
  return [`${id}: ${words}`, { tag: [`@s${scenario}`, ...(ids.has(id) ? [PENDING_TAG] : [])] }];
}
