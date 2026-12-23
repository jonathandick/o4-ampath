// The test backend over its REST API, as its well-known test administrator. For a throwaway test
// backend only; never a real one. OPENMRS_URL says where it is.
import process from 'node:process';
import { Buffer } from 'node:buffer';

/** Where the backend is, in the shape the forms engine's own backend calls take. */
export const BACKEND = {
  base: process.env.OPENMRS_URL ?? 'http://localhost:8080/openmrs',
  authorization: `Basic ${Buffer.from('admin:Admin123').toString('base64')}`,
};

async function request(method, path, body) {
  const res = await fetch(`${BACKEND.base}/ws/rest/v1${path}`, {
    method,
    headers: { Authorization: BACKEND.authorization, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  return { status: res.status, text: await res.text() };
}

/** One call. Anything but a success is an error that says what was asked and what was answered. */
export async function call(method, path, body) {
  const { status, text } = await request(method, path, body);
  if (status >= 300) throw new Error(`${method} ${path} answered ${status}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : undefined;
}

/** What is at a path, or null where the backend says there is nothing. */
export async function find(path) {
  const { status, text } = await request('GET', path);
  if (status === 404) return null;
  if (status >= 300) throw new Error(`GET ${path} answered ${status}: ${text.slice(0, 400)}`);
  return JSON.parse(text);
}

/** Every row of a list, read a page at a time. */
export async function every(path, v) {
  const rows = [];
  for (;;) {
    const page = await call('GET', `${path}?v=${v}&limit=100&startIndex=${String(rows.length)}`);
    rows.push(...page.results);
    if (page.results.length < 100) return rows;
  }
}

/** Makes a thing under a chosen id, or gives it the name asked for where it is already there. */
export async function named(resource, uuid, name, rest = {}) {
  const held = await find(`/${resource}/${uuid}?v=custom:(uuid,name)`);
  if (!held) await call('POST', `/${resource}`, { uuid, name, ...rest });
  else if (held.name !== name) await call('POST', `/${resource}/${uuid}`, { name });
}
