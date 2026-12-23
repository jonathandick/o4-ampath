// The running parts, for the two scenarios that are about them: the server stopped (11) and the
// start-over command (13). Only the containers of this distribution are touched, by their file.
import { Buffer } from 'node:buffer';
import { spawn, spawnSync } from 'node:child_process';
import { ask, SITE } from './backend.ts';
import { root } from './repo.ts';

const FILE = ['compose', '-f', 'test-backend/docker-compose.yml'];
export function compose(...args: string[]): void {
  const r = spawnSync('docker', [...FILE, ...args], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`docker compose ${args.join(' ')}: ${r.stderr.slice(-400)}`);
}
/** One of the top-level commands, with everything it printed. */
export function run(
  command: string,
  folder = root,
): Promise<{ status: number | null; printed: string }> {
  return new Promise((done, failed) => {
    let printed = '';
    const child = spawn(command, [], { cwd: folder, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (d: Buffer) => (printed += d.toString()));
    child.stderr.on('data', (d: Buffer) => (printed += d.toString()));
    child.on('error', failed);
    child.on('close', (status) => done({ status, printed }));
  });
}
/** Whether the test backend answers through the site's address, asked until it does or time is up. */
export async function backendAnswers(seconds: number): Promise<boolean> {
  for (const end = Date.now() + seconds * 1000; ;) {
    const r = await ask('GET', '/session').catch(() => undefined);
    if ((r?.body as { authenticated?: boolean } | undefined)?.authenticated === true) return true;
    if (Date.now() > end) return false;
    await new Promise((done) => setTimeout(done, 1_000));
  }
}
/** What the site says it was built from (`/o4-version`). */
export async function version(): Promise<{ commit: string; uncommitted: boolean; built: string }> {
  const text = await (
    await fetch(`${SITE}/o4-version`, { signal: AbortSignal.timeout(10_000) })
  ).text();
  const line = (name: string) => new RegExp(`^${name}: *(.*)$`, 'm').exec(text)?.[1]?.trim() ?? '';
  return {
    commit: line('Commit'),
    uncommitted: line('Uncommitted changes') !== 'no',
    built: line('Built'),
  };
}
