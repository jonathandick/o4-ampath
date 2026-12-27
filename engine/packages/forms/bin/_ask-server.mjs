/* global AbortSignal, Buffer, URL */
// What the form checker's command asks a server (--server): concepts, by GET, and nothing else.
// specs/form-checker-rulings.md, C4. The login goes in one header and into no message; no message
// quotes anything the server sent. The library code (../src) makes no request.
import http from 'node:http';
import https from 'node:https';

const WANTED =
  'custom:(uuid,display,retired,datatype:(display),answers:(uuid),allowDecimal,hiAbsolute,lowAbsolute)';
const WAIT_MS = 10_000;
const AT_ONCE = 4;

/** Why the server could not be used, as the command prints it. */
export class ServerProblem extends Error {}

/** The address without a closing stroke, or a refusal. An address with a login in it is not quoted. */
function rootOf(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    url = undefined;
  }
  if (url === undefined || !['http:', 'https:'].includes(url.protocol))
    throw new ServerProblem(
      '--server needs the address of a server, beginning http:// or https://.',
    );
  if (url.username !== '' || url.password !== '' || address.includes('@'))
    throw new ServerProblem(
      '--server takes an address with no login in it; the login is read from OPENMRS_USER and OPENMRS_PASSWORD.',
    );
  if (url.search !== '' || url.hash !== '')
    throw new ServerProblem('--server takes the root address of the backend, with no ? or # part.');
  return url.href.replace(/\/+$/, '');
}

/** One GET: the status, and the body of a 200. */
function get(url, options) {
  return new Promise((resolve, reject) => {
    const transport = url.startsWith('https:') ? https : http;
    const request = transport.request(url, { ...options, method: 'GET' }, (response) => {
      const parts = [];
      response.on('data', (part) => parts.push(part));
      response.on('error', reject);
      response.on('end', () =>
        resolve({ status: response.statusCode, body: Buffer.concat(parts).toString('utf8') }),
      );
    });
    request.on('error', reject);
    request.end();
  });
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** A concept of the server as the checker's dictionary holds one. */
function entryOf(said, address) {
  if (!isObject(said) || typeof said.uuid !== 'string')
    throw new ServerProblem(`the server at ${address} answered a concept with something else.`);
  const datatype = isObject(said.datatype) ? said.datatype.display : undefined;
  const answers = Array.isArray(said.answers)
    ? said.answers.flatMap((each) => (typeof each?.uuid === 'string' ? [each.uuid] : []))
    : [];
  const limits = Object.fromEntries(
    ['lowAbsolute', 'hiAbsolute']
      .filter((name) => typeof said[name] === 'number')
      .map((name) => [name, said[name]]),
  );
  return {
    source: 'server',
    ...(typeof datatype === 'string' ? { datatype } : {}),
    // A server gives an empty list of answers for every concept that is not a list.
    ...(answers.length > 0 || datatype === 'Coded' ? { answers } : {}),
    ...(said.allowDecimal === false ? { allowDecimal: false } : {}),
    ...(Object.keys(limits).length > 0 ? { limits } : {}),
  };
}

/**
 * Asks the server for each concept, once. Gives the address as a root, and each concept the server
 * has by the concept as written; one it answers 404 for is left out. Anything else throws.
 */
export async function askServer(address, concepts, login) {
  const root = rootOf(address);
  const agent = new (root.startsWith('https:') ? https : http).Agent({
    keepAlive: true,
    maxSockets: AT_ONCE,
  });
  const authorization = `Basic ${Buffer.from(`${login.user}:${login.password}`).toString('base64')}`;
  const held = new Map();
  let asked = 0;
  const ask = async (concept) => {
    // "." and ".." are no concept, and in an address they would ask for something else.
    if (concept === '.' || concept === '..') return;
    asked += 1;
    const url = `${root}/ws/rest/v1/concept/${encodeURIComponent(concept.toWellFormed())}?v=${WANTED}`;
    const signal = AbortSignal.timeout(WAIT_MS);
    let answer;
    try {
      answer = await get(url, { agent, signal, headers: { authorization } });
    } catch {
      throw new ServerProblem(
        signal.aborted
          ? `the server at ${address} did not answer within ten seconds.`
          : `the server at ${address} could not be reached.`,
      );
    }
    if (answer.status === 404) return;
    if (answer.status === 401 || answer.status === 403)
      throw new ServerProblem(
        `the server at ${address} refused the login (${String(answer.status)}).`,
      );
    if (answer.status !== 200)
      throw new ServerProblem(
        `the server at ${address} answered a concept with ${String(answer.status)}.`,
      );
    let said;
    try {
      said = JSON.parse(answer.body);
    } catch {
      said = undefined;
    }
    held.set(concept, entryOf(said, address));
  };
  let next = 0;
  const worker = async () => {
    while (next < concepts.length) await ask(concepts[next++]);
  };
  try {
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    // A wrong path answers 404 to everything, which would read as a form with every concept missing.
    if (asked >= 2 && held.size === 0)
      throw new ServerProblem(
        `the server at ${address} has none of the ${String(asked)} concepts asked for; the address may not be the backend's root.`,
      );
  } finally {
    agent.destroy();
  }
  return held;
}
