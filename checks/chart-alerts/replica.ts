// The site's replica, asked and for a moment changed by the checks, never by the stand-in. Nothing
// is changed in place: a table is set aside under another name, a copy stands in for it, and the
// table itself is put back. What the design states and this rests on: a service `replica` and a
// service `etl-stand-in` in test-backend/docker-compose.yml, MySQL, the tables
// etl.flat_hiv_summary_v15b and etl.o4_copy, the login chart_reader.
import { spawnSync } from 'node:child_process';
import { compose } from '../lib/docker.ts';
import { root } from '../lib/repo.ts';
import { ask, addressOf, NOBODY } from './stand-in.ts';

export const REPLICA = 'replica';
export const STAND_IN = 'etl-stand-in';
export const READER = 'chart_reader';
const SUMMARY = 'flat_hiv_summary_v15b';
const COPY = 'o4_copy';
const aside = (table: string): string => `check_aside_${table}`;

/** Asked of a database server through its own command-line client; its password is its own. */
export function sql(text: string, service = REPLICA): string[][] {
  const r = spawnSync(
    'docker',
    [
      ...['compose', '-f', 'test-backend/docker-compose.yml', 'exec', '-T', service, 'sh', '-c'],
      'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot --batch --skip-column-names',
    ],
    { cwd: root, input: text, encoding: 'utf8', timeout: 60_000 },
  );
  if (r.status !== 0)
    throw new Error(`the service "${service}" could not be asked: ${r.stderr.trim().slice(-300)}`);
  return r.stdout
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));
}
const there = (table: string): boolean =>
  sql(
    `select 1 from information_schema.tables where table_schema = 'etl' and table_name = '${table}'`,
  ).length > 0;
/** What an earlier check, or one cut off, set aside is back where it was. */
function putBack(): void {
  for (const table of [SUMMARY, COPY])
    if (there(aside(table)))
      sql(`drop table if exists etl.${table}; rename table etl.${aside(table)} to etl.${table};`);
}
async function whileAside<T>(
  tables: string[],
  copied: boolean,
  work: () => Promise<T>,
): Promise<T> {
  putBack();
  for (const table of tables)
    if (!there(table)) throw new Error(`the replica has no table etl.${table}`);
  try {
    for (const table of tables)
      sql(
        `set sql_mode = ''; rename table etl.${table} to etl.${aside(table)};` +
          (copied
            ? `create table etl.${table} like etl.${aside(table)};
               insert into etl.${table} select * from etl.${aside(table)};`
            : ''),
      );
    return await work();
  } finally {
    putBack();
  }
}
/** The work is done while the summary table may be changed with setOn; the table is then put back. */
export const whileChanged = <T>(work: () => Promise<T>): Promise<T> =>
  whileAside([SUMMARY], true, work);
/** The work is done as on a computer where reports/chart.sh has never been run. */
export const whileNoTable = <T>(work: () => Promise<T>): Promise<T> =>
  whileAside([SUMMARY, COPY], false, work);

/** Columns set on a patient's rows, or on everybody else's. A change that changes nothing is a fault. */
export function setOn(whose: { of: string } | { notOf: string }, columns: string): void {
  const rows = 'of' in whose ? `uuid = '${whose.of}'` : `uuid <> '${whose.notOf}'`;
  const [changed] = sql(
    `set sql_mode = ''; update etl.${SUMMARY} set ${columns} where ${rows}; select row_count();`,
  ).at(-1) ?? ['0'];
  if (Number(changed) < 1) throw new Error(`the check changed no row: ${columns} where ${rows}`);
}

/** The work is done with the copy's time moved back, so that the copy is this many hours old. */
export function whileCopyIs<T>(
  hoursOld: number,
  takenAt: string,
  work: () => Promise<T>,
): Promise<T> {
  return whileAside([COPY], true, () => {
    const minutes = Math.round(hoursOld * 60 - (Date.now() - Date.parse(takenAt)) / 60_000);
    const times = sql(
      `select column_name from information_schema.columns where table_schema = 'etl'
         and table_name = '${COPY}' and data_type in ('datetime', 'timestamp')`,
    ).map(([name]) => `${String(name)} = ${String(name)} - interval ${String(minutes)} minute`);
    if (times.length === 0)
      throw new Error(`etl.${COPY} has no column of a date and a time for the check to move`);
    sql(`update etl.${COPY} set ${times.join(', ')};`);
    return work();
  });
}

/** Until something other than the web server answers at the stand-in's address. */
export async function standInAnswers(seconds = 60): Promise<void> {
  for (const end = Date.now() + seconds * 1000; ;) {
    const said = await ask(addressOf(NOBODY)).catch(() => undefined);
    if (said?.mark) return;
    if (Date.now() > end)
      throw new Error(`the stand-in did not answer within ${String(seconds)} seconds`);
    await new Promise((done) => setTimeout(done, 500));
  }
}
/** The work is done with a service stopped, or held still (it takes a question and never answers). */
export async function whileService<T>(
  service: string,
  how: 'stopped' | 'held still',
  work: () => Promise<T>,
): Promise<T> {
  compose(how === 'stopped' ? 'stop' : 'pause', service);
  try {
    return await work();
  } finally {
    compose(how === 'stopped' ? 'start' : 'unpause', service);
    if (service === REPLICA)
      for (let tries = 0; ; tries++)
        try {
          sql('select 1');
          break;
        } catch (e) {
          if (tries > 60) throw e;
          await new Promise((done) => setTimeout(done, 1_000));
        }
    // Should it not come back, what the work itself found is not hidden; the next question says it.
    await standInAnswers().catch(() => undefined);
  }
}
export async function restartStandIn(): Promise<void> {
  compose('restart', STAND_IN);
  await standInAnswers();
}

/** Every table of the replica that is ours to look at, each with a sum over all it holds. */
export function sumsOfTheReplica(): string[] {
  const tables = sql(
    `select concat(table_schema, '.', table_name) from information_schema.tables
       where table_schema in ('etl', 'amrs') and table_type = 'BASE TABLE' order by 1`,
  ).map(([name]) => String(name));
  if (!tables.includes(`etl.${SUMMARY}`))
    throw new Error(`the replica has no table etl.${SUMMARY}`);
  return sql(`checksum table ${tables.join(', ')}`).map((row) => row.join(' '));
}
/**
 * The same of the record's own database: what is known of patients. Logging in writes to the
 * record's list of users by itself, so that and the like are not looked at.
 */
export function sumsOfTheRecord(): string[] {
  const tables =
    'person person_name patient patient_identifier patient_program visit encounter obs orders';
  const sums = sql(
    `checksum table ${tables
      .split(' ')
      .map((t) => `openmrs.${t}`)
      .join(', ')}`,
    'db',
  ).map((row) => row.join(' '));
  const missing = sums.filter((s) => s.endsWith(' NULL'));
  if (missing.length > 0) throw new Error(`the record has no ${missing.join(', ')}`);
  return sums;
}
/** What the stand-in's login may do, line by line, as the server says it. */
export function rightsOfTheReader(): string[] {
  const users = sql(
    `select concat(quote(user), '@', quote(host)) from mysql.user where user = '${READER}'`,
  );
  if (users.length === 0) throw new Error(`the replica has no login ${READER}`);
  return users.flatMap(([user]) => sql(`show grants for ${String(user)}`).map(([g]) => String(g)));
}
