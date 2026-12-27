// The stand-in for AMPATH's report server: one address, answered in AMPATH's shape from the site's
// replica, for made-up patients. README.md lists every difference from AMPATH's server.
//
//   GET /openmrs/etl/patient/{patient}/hiv-clinical-reminder/{day}
//
// Every other address is refused with 404 and a sentence, never with an empty success: AMPATH's
// screens read an empty answer as "this patient has none". It only reads. It never logs a cookie
// or a patient's identifier, and never sends a query's text or the database's own words.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import mysql from 'mysql2/promise';
import { ampathProgram, type AmpathReminder, type AmpathResult } from './ampath-program.ts';
import { ageOfCopy, passedOn, TPT_INITIATION, type TheList } from './clinical/reminders-here.ts';
import { makeQuery } from './query.ts';

const PORT = Number(process.env.O4_STAND_IN_PORT ?? 8081);
const BACKEND = process.env.O4_BACKEND_URL ?? 'http://backend:8080/openmrs';
const PREFIX = '/openmrs/etl/';
const TABLE = 'flat_hiv_summary_v15b';
/** How long the record, the replica or AMPATH's program may take before the answer is a failure. */
const PATIENCE = 8_000;
const MARK = { 'X-O4-Stand-In': 'made-up data' };
const SOURCE = {
  repository: 'AMPATH/etl-rest-server',
  commit: 'e2db4e4cd9d0d9cffc30cc87b318494fd220fdb9',
  file: 'service/patient-reminder.service.js',
};
/** Where AMPATH's program writes each reminder worked out here, and the facts of the visit it reads. */
const EVIDENCE: Record<string, { lines: string; visit: string[]; person: string[] }> = {
  [TPT_INITIATION]: { lines: '462-479', visit: ['ipt_start_date', 'on_ipt'], person: ['birthdate'] },
  'Contraception start reminder': {
    lines: '884-900',
    visit: ['is_pregnant', 'with_pregnancy_intentions', 'contraceptive_method'],
    person: ['birthdate', 'gender'],
  },
};
const LIST = JSON.parse(
  readFileSync(new URL('./clinical/worked-out-here.json', import.meta.url), 'utf8'),
) as TheList;
const QUERY = makeQuery();

const pool = mysql.createPool({
  host: process.env.O4_REPLICA_HOST ?? 'replica',
  user: process.env.O4_REPLICA_USER ?? 'chart_reader',
  password: process.env.O4_REPLICA_PASSWORD ?? '',
  timezone: 'Z',
  connectTimeout: 4_000,
  connectionLimit: 8,
});

class Refusal extends Error {
  status: number;
  more: Record<string, unknown>;
  constructor(status: number, words: string, more: Record<string, unknown> = {}) {
    super(words);
    this.status = status;
    this.more = more;
  }
}
const ours = (basis?: Record<string, unknown>): Record<string, unknown> => ({
  standIn: true,
  data: 'made-up',
  notAmpath: true,
  workedOutHere: LIST.workedOutHere,
  ...(basis ? { basis } : {}),
});
/** A failure as AMPATH's server gives one, status 500; its body says why, for the grey line. */
const failure = (state: 'no table' | 'could not be read'): Refusal =>
  new Refusal(500, 'The stand-in could not work out the reminders.', {
    o4: ours({ table: TABLE, state }),
  });

function within<T>(what: Promise<T>, onLate: () => void = () => undefined): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onLate();
      reject(new Error('too late'));
    }, PATIENCE);
  });
  return Promise.race([what, late]).finally(() => clearTimeout(timer));
}

const IDENTIFIER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;
}

/** Would the record itself show this patient to this user? Gone by the backend's status alone. */
async function askTheRecord(patient: string, cookies: string | undefined): Promise<void> {
  const session = /(?:^|;\s*)(JSESSIONID=[^;\s]+)/.exec(cookies ?? '')?.[1];
  if (!session) throw new Refusal(401, 'Not logged in.');
  let status: number;
  try {
    const answer = await fetch(`${BACKEND}/ws/rest/v1/patient/${patient}?v=custom:(uuid)`, {
      headers: { Cookie: session, Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(PATIENCE),
    });
    status = answer.status;
    await answer.body?.cancel();
  } catch {
    throw new Refusal(500, 'The stand-in could not ask the record whether this user may see this patient.');
  }
  if (status === 200) return;
  if (status === 401) throw new Refusal(401, 'Not logged in.');
  if (status === 403) throw new Refusal(403, 'This user may not read patients.');
  if (status === 404) throw new Refusal(404, 'No such patient.');
  throw new Refusal(500, 'The stand-in could not ask the record whether this user may see this patient.');
}

type Row = Record<string, unknown>;
interface Read {
  copy: { copy_taken_at: Date; built_at: Date };
  /** AMPATH's query's one row, or none. */
  row: Row | undefined;
  /** Our own narrow reading of the same visit's row, for the guard and the evidence. */
  visit: Row | undefined;
  rows: number;
  newest: Date | null;
}
/** Codes of the database that mean "reports/chart.sh has not made this yet". */
const NOT_MADE = new Set([1045, 1049, 1142, 1143, 1146]);

async function readTheReplica(patient: string, day: string): Promise<Read> {
  const until = `${day} 23:59:59`; // the day taken to its end, as AMPATH's route does
  let connection: mysql.PoolConnection | undefined;
  try {
    connection = await within(pool.getConnection());
    const held = connection;
    return await within(
      (async (): Promise<Read> => {
        const [copies] = await held.execute<mysql.RowDataPacket[]>(
          'select copy_taken_at, built_at from etl.o4_copy limit 1',
        );
        const copy = copies[0] as Read['copy'] | undefined;
        if (!copy) throw Object.assign(new Error('no row'), { errno: 1146 });
        const [found, fields] = await held.execute<mysql.RowDataPacket[][]>(
          { sql: QUERY.sql, rowsAsArray: true },
          QUERY.parameters.map((p) => (p === 'patientUuid' ? patient : until)),
        );
        // Of two columns with one name the later one wins, as the reminders page takes it.
        const first = found[0] as unknown[] | undefined;
        const row = first && Object.fromEntries(fields.map((f, i) => [f.name, first[i]]));
        const [counted] = await held.execute<mysql.RowDataPacket[]>(
          `select count(*) as n, max(encounter_datetime) as newest from etl.${TABLE}
           where uuid = ? and is_clinical_encounter = 1`,
          [patient],
        );
        const [visits] = await held.execute<mysql.RowDataPacket[]>(
          `select encounter_id, encounter_datetime, on_ipt, ipt_start_date, is_pregnant,
                  with_pregnancy_intentions, contraceptive_method
           from etl.${TABLE}
           where uuid = ? and is_clinical_encounter = 1 and encounter_datetime < ?
           order by encounter_datetime desc limit 1`,
          [patient, until],
        );
        const [people] = await held.execute<mysql.RowDataPacket[]>(
          'select birthdate, gender from amrs.person where uuid = ? limit 1',
          [patient],
        );
        return {
          copy,
          row,
          visit: visits[0] && { ...visits[0], ...people[0] },
          rows: Number(counted[0]?.n ?? 0),
          newest: (counted[0]?.newest as Date | null | undefined) ?? null,
        };
      })(),
      () => held.destroy(),
    );
  } catch (e) {
    const errno = (e as { errno?: number }).errno;
    throw failure(typeof errno === 'number' && NOT_MADE.has(errno) ? 'no table' : 'could not be read');
  } finally {
    try {
      connection?.release();
    } catch {
      // A connection destroyed for being late is already gone.
    }
  }
}

const asValue = (v: unknown): unknown =>
  v instanceof Date ? (Number.isNaN(v.getTime()) ? null : v.toISOString()) : (v ?? null);

async function reminders(patient: string, day: string): Promise<Record<string, unknown>> {
  const read = await readTheReplica(patient, day);
  const basis = {
    table: TABLE,
    copyTakenAt: read.copy.copy_taken_at.toISOString(),
    builtAt: read.copy.built_at.toISOString(),
    dateAsked: day,
    newestVisitInTable: read.newest ? read.newest.toISOString() : null,
    rows: read.rows,
    state: read.rows === 0 ? 'no rows for this patient' : ageOfCopy(read.copy.copy_taken_at, new Date()),
  };
  // No row, or one of AMPATH's seven care statuses: an empty list, as at AMPATH.
  if (!read.row || !read.visit || Number(read.row.hide_patient_reminder) === 1)
    return { result: { reminders: [] }, o4: { ...ours(basis), withheld: [] } };

  let given: AmpathResult;
  try {
    const generate = await ampathProgram();
    // The laboratory systems are never asked: the list of unfinished viral loads is empty.
    given = await within(generate([read.row], []));
  } catch {
    throw failure('could not be read');
  }
  const visit = read.visit;
  const { shown, withheld } = passedOn<AmpathReminder>(
    given.reminders,
    { on_ipt: visit.on_ipt, ipt_start_date: visit.ipt_start_date },
    LIST,
  );
  const evidenced = shown.map((reminder) => {
    const evidence = EVIDENCE[reminder.title];
    return {
      ...reminder,
      o4: {
        ampath: { ...SOURCE, lines: evidence?.lines },
        facts: [
          ...(evidence?.visit ?? []).map((column) => ({
            column,
            value: asValue(visit[column]),
            visitRecord: visit.encounter_id,
            visitDate: asValue(visit.encounter_datetime),
          })),
          ...(evidence?.person ?? []).map((column) => ({ column, value: asValue(visit[column]) })),
        ],
      },
    };
  });
  return { result: { ...given, reminders: evidenced }, o4: { ...ours(basis), withheld } };
}

function send(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    ...MARK,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(text),
  });
  res.end(text);
}

async function answer(req: IncomingMessage): Promise<{ status: number; body: unknown }> {
  if (req.method !== 'GET')
    throw new Refusal(405, 'The stand-in only reads: nothing can be sent to it.');
  const path = (req.url ?? '').split('?')[0] ?? '';
  let parts: string[] = [];
  try {
    if (path.startsWith(PREFIX)) parts = path.slice(PREFIX.length).split('/').map(decodeURIComponent);
  } catch {
    parts = [];
  }
  const [kind, patient = '', what, day = '', ...more] = parts;
  if (kind !== 'patient' || what !== 'hiv-clinical-reminder' || parts.length !== 4 || more.length > 0)
    throw new Refusal(404, 'The stand-in does not answer this address.');
  if (!IDENTIFIER.test(patient) || !isDay(day))
    throw new Refusal(400, 'That is not a patient’s identifier and a day (year-month-day).');
  await askTheRecord(patient.toLowerCase(), req.headers.cookie);
  return { status: 200, body: await reminders(patient.toLowerCase(), day) };
}

createServer((req, res) => {
  const began = Date.now();
  const done = (status: number, body: unknown): void => {
    send(res, status, body);
    console.log(`${req.method ?? ''} ${String(status)} ${String(Date.now() - began)} ms`);
  };
  answer(req).then(
    ({ status, body }) => done(status, body),
    (e: unknown) => {
      if (e instanceof Refusal) done(e.status, { error: e.message, ...e.more });
      else done(500, { error: 'The stand-in failed.' });
    },
  );
}).listen(PORT, () => {
  console.log(`The stand-in for AMPATH's report server answers on ${String(PORT)}. Made-up data only.`);
});
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => process.exit(0));
