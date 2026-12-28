// The real server's guard on a saved observation, for the made-up server that keeps
// (page/keeping-server.ts), where a check sets `setup.server.guards`. A saved observation may be struck
// out and not changed: a request that names one by its identity with a value is refused where a
// diagnosis or a test order is in it too (docs/forms/nested-groups-finding.md, at the top of the
// repository, section 18, part (1), and docs/forms/changed-answer-trial.md, rows O1 and O3).
//
// The panel hands its edit to the data layer, which makes the request; what the guard looks at is that
// request. So the edit is put through the data layer's own `editEncounter`, on a server that takes
// everything, and the request it would send is read. The panel itself is still answered by the made-up
// server.
import { editEncounter } from '../../../packages/core/src/data/encounters.js';

type Entry = Record<string, unknown> & { groupMembers?: Entry[] };
interface Request {
  obs?: Entry[];
  diagnoses?: unknown[];
  orders?: unknown[];
}
const MADE_UP = 'http://made-up-guard';

/** The request the data layer would send for the edit. */
async function requestOf(uuid: string, edit: unknown): Promise<Request> {
  let body: Request = {};
  const real = window.fetch;
  window.fetch = (...args: Parameters<typeof fetch>) => {
    const [asked, init] = args;
    if (typeof asked !== 'string' || !asked.startsWith(MADE_UP)) return real(...args);
    if (init?.method === 'POST') body = JSON.parse(init.body as string) as Request;
    return Promise.resolve(
      Response.json({ patient: { uuid: 'patient-made-up-1' }, diagnoses: [] }),
    );
  };
  try {
    await editEncounter(uuid, edit as Parameters<typeof editEncounter>[1], { base: MADE_UP });
  } finally {
    window.fetch = real;
  }
  return body;
}
const inPlace = (list: Entry[]): boolean =>
  list.some((o) => ('uuid' in o && 'value' in o) || inPlace(o.groupMembers ?? []));

/** The server's own words where its guard refuses the edit; `null` where it lets it through. */
export async function guardRefuses(uuid: string, edit: unknown): Promise<string | null> {
  const { obs = [], diagnoses = [], orders = [] } = await requestOf(uuid, edit);
  return inPlace(obs) && diagnoses.length + orders.length > 0
    ? 'Editing the fields [valueNumeric] on Obs is not allowed'
    : null;
}
