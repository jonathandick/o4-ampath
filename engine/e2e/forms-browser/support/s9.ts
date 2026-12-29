// What sprint 9's browser scenarios share: an earlier encounter of a kind, a day and an hour as the
// screen writes them, and a visit ended and opened again on the server. Written from
// specs/o4-forms-s9-amendment.md and the design note, section 22e; the screen's
// code is not read. Every patient is made up, and removed by the check.
import { expect, type Locator } from '@playwright/test';
import { restOk } from '../../forms/support/s6-backend.js';
import { daysAgo as dayAgo, inCity, written } from './s10.js';
import { fixtures } from './site.js';

export const hourOf = (instant: string): string => new Date(instant).toISOString().slice(11, 16);

/**
 * An encounter of the kind, so many days ago, with one answer; what the server calls its kind, and its
 * day by the clock of the zone given. It is made at 22:30 UTC whenever the check is run, an hour at
 * which that day is not the UTC day in a zone well ahead of UTC.
 */
export async function earlier(
  patient: string,
  encounterType: string,
  daysAgo: number,
  concept: string,
  value: number,
  timeZone: string,
): Promise<{ from: string; day: string }> {
  const { location, provider, role } = await fixtures();
  const made = await restOk<{ uuid: string }>('POST', '/encounter', {
    patient,
    encounterType,
    location: location.uuid,
    encounterDatetime: `${dayAgo(daysAgo)}T22:30:00.000+0000`,
    encounterProviders: [{ provider: provider.uuid, encounterRole: role.uuid }],
    obs: [{ concept, value }],
  });
  const held = await restOk<{ encounterDatetime: string; encounterType: { display: string } }>(
    'GET',
    `/encounter/${made.uuid}?v=custom:(encounterDatetime,encounterType:(display))`,
  );
  return {
    from: held.encounterType.display,
    day: written(inCity(held.encounterDatetime, timeZone).day),
  };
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
