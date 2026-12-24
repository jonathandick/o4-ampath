// The requests a check's calls send, body and all (sprint 6: "one request", "sends no `diagnoses`
// key"). Written by session 6D. Import this file FIRST: it stands in front of `fetch` before
// support/backend.ts and the data layer are loaded, and passes every request on unchanged.
export interface Sent {
  method: string;
  url: string;
  body: unknown;
}
const real = globalThis.fetch;
let log: Sent[] | undefined;
globalThis.fetch = (...args: Parameters<typeof fetch>) => {
  if (log) {
    const [asked, init] = args;
    const request = asked instanceof Request ? asked : undefined;
    const text = init?.body;
    log.push({
      method: (init?.method ?? request?.method ?? 'GET').toUpperCase(),
      url: request?.url ?? (asked instanceof URL ? asked.href : (asked as string)),
      body: typeof text === 'string' ? (JSON.parse(text) as unknown) : undefined,
    });
  }
  return real(...args);
};
/** Runs `fn` and gives every request made while it ran, in order, and those that write. */
export async function recorded<T>(
  fn: () => Promise<T>,
): Promise<{ value: T; all: Sent[]; writes: Sent[] }> {
  const mine: Sent[] = [];
  log = mine;
  try {
    const value = await fn();
    return { value, all: mine, writes: mine.filter((r) => r.method !== 'GET') };
  } finally {
    log = undefined;
  }
}
