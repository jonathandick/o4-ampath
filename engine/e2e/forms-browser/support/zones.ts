// The two zones a browser scenario's days and hours depend on, each read and never assumed: the
// server's, by which it holds a day given with no zone, and the browser's, by which the screen speaks.
import type { Page } from '@playwright/test';
import { serverZone } from '../../forms/support/backend.js';
import { inCity } from './s10.js';

export const browserZone = (page: Page): Promise<string> =>
  page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);

/** The day of an instant by the server's clock: 2026-12-24. */
export const serverDay = async (instant: string | number): Promise<string> =>
  inCity(instant, await serverZone()).day;
