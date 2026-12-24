// What sprint 9's browser scenarios share: an earlier encounter of a kind, a day and an hour as the
// screen writes them, and a visit ended and opened again on the server. Written from
// specs/o4-forms-s9-amendment.md and the design note, section 22e; the screen's
// code is not read. Every patient is made up, and removed by the check.
import { expect, type Locator } from '@playwright/test';
import { restOk } from '../../forms/support/s6-backend.js';
import { fixtures } from './site.js';

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
/** An instant of the server as the screen writes its day, the browser being in UTC: "24 Sep 2026". */
export function dayOf(instant: string): string {
  const d = new Date(instant);
  return `${String(d.getUTCDate())} ${MONTHS[d.getUTCMonth()] ?? ''} ${String(d.getUTCFullYear())}`;
}
export const hourOf = (instant: string): string => new Date(instant).toISOString().slice(11, 16);

/** An encounter of the kind, so many days ago, with one answer; and what the server calls its kind. */
export async function earlier(
  patient: string,
  encounterType: string,
  daysAgo: number,
  concept: string,
  value: number,
): Promise<{ from: string; day: string }> {
  const { location, provider, role } = await fixtures();
  const made = await restOk<{ uuid: string }>('POST', '/encounter', {
    patient,
    encounterType,
    location: location.uuid,
    encounterDatetime: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
    encounterProviders: [{ provider: provider.uuid, encounterRole: role.uuid }],
    obs: [{ concept, value }],
  });
  const held = await restOk<{ encounterDatetime: string; encounterType: { display: string } }>(
    'GET',
    `/encounter/${made.uuid}?v=custom:(encounterDatetime,encounterType:(display))`,
  );
  return { from: held.encounterType.display, day: dayOf(held.encounterDatetime) };
}

/** When the server says the visit ended, or null. */
export const stopped = async (visit: string): Promise<string | null> =>
  (
    await restOk<{ stopDatetime: string | null }>(
      'GET',
      `/visit/${visit}?v=custom:(uuid,stopDatetime)`,
    )
  ).stopDatetime;
/** The visit ended on the server some minutes ago, so that a form dated now falls after its end. */
export const endedAgo = (visit: string, minutes = 5): Promise<unknown> =>
  restOk('POST', `/visit/${visit}`, {
    stopDatetime: new Date(Date.now() - minutes * 60_000).toISOString(),
  });
export async function reopen(visit: string): Promise<void> {
  await restOk('POST', `/visit/${visit}`, { stopDatetime: null });
  expect(await stopped(visit)).toBeNull();
}

/** Wholly inside the window and not under anything else, as it stands: nothing here scrolls. */
export const plainlySeen = (target: Locator): Promise<boolean> =>
  target.evaluate((el) => {
    const b = el.getBoundingClientRect();
    if (b.height === 0 || b.top < -1 || b.bottom > window.innerHeight + 1) return false;
    return [b.top + 2, b.bottom - 2].every((y) => {
      const at = document.elementFromPoint(b.left + Math.min(20, b.width / 2), y);
      return at !== null && (el.contains(at) || at.contains(el));
    });
  });
