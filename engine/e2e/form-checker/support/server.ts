// A stand-in server for scenario 22: it answers for the concepts it is given, says 404 for every
// other, asks for a login, and writes down what it is asked. It listens on this computer only.
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Dictionary } from './made-up.js';
import type { Json } from './files.js';

export const LOGIN = { OPENMRS_USER: 'made-up-user', OPENMRS_PASSWORD: 'made-up-secret-7d1f' };
export interface Asked {
  method: string;
  path: string;
  body: string;
}
export interface StandIn {
  /** The address to give the command. */
  address: string;
  host: string;
  asked: Asked[];
  close(): Promise<void>;
}

const CONCEPT = /^\/openmrs\/ws\/rest\/v1\/concept\/([^/]+)$/;

export async function standIn(
  dictionary: Dictionary,
  login: typeof LOGIN = LOGIN,
): Promise<StandIn> {
  const asked: Asked[] = [];
  const wanted = `Basic ${Buffer.from(`${login.OPENMRS_USER}:${login.OPENMRS_PASSWORD}`).toString('base64')}`;
  const server = http.createServer((request, response) => {
    let body = '';
    request.on('data', (part: Buffer) => (body += part.toString('utf8')));
    request.on('end', () => {
      const url = new URL(request.url ?? '/', 'http://stand-in');
      asked.push({ method: request.method ?? '', path: url.pathname, body });
      const answer = (status: number, said: Json): void => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify(said));
      };
      if (request.headers.authorization !== wanted)
        return answer(401, { error: 'made-up refusal' });
      const id = decodeURIComponent(CONCEPT.exec(url.pathname)?.[1] ?? '');
      const held = dictionary.concepts[id];
      if (held === undefined) return answer(404, { error: { message: 'made-up: not found' } });
      const answers = (held['answers'] ?? []) as string[];
      return answer(200, {
        uuid: id,
        display: 'Made-up concept',
        retired: false,
        datatype: { display: held['datatype'] },
        answers: answers.map((uuid) => ({ uuid })),
        allowDecimal: null,
        hiAbsolute: null,
        lowAbsolute: null,
      });
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const host = `127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  return {
    address: `http://${host}/openmrs`,
    host,
    asked,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
