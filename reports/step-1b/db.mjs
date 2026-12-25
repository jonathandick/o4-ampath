// Step 1b: a question to the test backend's database server, through the database's own
// command-line client inside its Docker container. The login is the test backend's well-known one
// (engine/openmrs/docker-compose.yml). Only this computer's container is reached.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const COMPOSE = fileURLToPath(new URL('../../engine/openmrs/docker-compose.yml', import.meta.url));
export const CLIENT = ['compose', '-f', COMPOSE, 'exec', '-T', 'db', 'mysql', '-uroot', '-popenmrs'];

/** The rows of one query, each a list of texts; a null comes back as the text "NULL". */
export function query(sql) {
  const text = execFileSync('docker', [...CLIENT, '--batch', '--skip-column-names', '-e', sql], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  return text
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => line.split('\t'));
}
