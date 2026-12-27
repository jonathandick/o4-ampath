// Step 1b: a question to the database server the replica is on, through the database's own
// command-line client inside its Docker container. The login is the test backend's well-known one
// (engine/openmrs/docker-compose.yml). Only this computer's containers are reached.
//
// O4_REPLICA says which server (reports/replica/server.sh): `mysql`, the default, the throwaway
// MySQL of reports/replica/docker-compose.yml; `mysql80`, MySQL 8.0.46;
// `mysql56`, an old one, for comparison; `mariadb`, the test backend's own; `site`, the SITE's
// own replica, fed from the site's own test backend (test-backend/docker-compose.yml), for the
// chart and never for a report (reports/chart.sh).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const compose = (file) => [
  'compose',
  '-f',
  fileURLToPath(new URL(`../../${file}`, import.meta.url)),
  'exec',
  '-T',
];
export const SERVER = process.env.O4_REPLICA || 'mysql';
if (!['mysql', 'mysql80', 'mysql56', 'mariadb', 'site'].includes(SERVER))
  throw new Error(`O4_REPLICA is mysql, mysql80, mysql56, mariadb or site, not ${SERVER}`);
const SITE = 'test-backend/docker-compose.yml';
export const BACKEND_CLIENT = [
  ...compose(SERVER === 'site' ? SITE : 'engine/openmrs/docker-compose.yml'),
  'db',
  'mysql',
  '-uroot',
  '-popenmrs',
];
const replicaClient = (file, service = 'db') => [
  ...compose(file),
  '-e',
  'MYSQL_PWD=openmrs',
  service,
  'mysql',
  '--default-character-set=utf8',
  '-uroot',
];
export const CLIENT =
  SERVER === 'mariadb'
    ? BACKEND_CLIENT
    : SERVER === 'site'
      ? replicaClient(SITE, 'replica')
      : replicaClient(
          `reports/replica/${SERVER === 'mysql' ? 'docker-compose.yml' : `docker-compose.${SERVER}.yml`}`,
        );

const ask = (client, sql) =>
  execFileSync('docker', [...client, '--batch', '--skip-column-names', '-e', sql], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  })
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => line.split('\t'));

/** The rows of one query, each a list of texts; a null comes back as the text "NULL". */
export const query = (sql) => ask(CLIENT, sql);
/** The same, asked of the test backend's own database whichever server the replica is on. */
export const backendQuery = (sql) => ask(BACKEND_CLIENT, sql);
