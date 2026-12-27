// Runs the checks and says, by name, what was green, what was red and what was not run. Started by
// ../check, which runs the guard first and installs these packages when they are not there.
//
//   node checks/run.ts quick          what needs no browser and no test backend
//   node checks/run.ts all            quick, then the thirteen scenarios
//   node checks/run.ts only 6 8 ...   only the scenarios of those numbers
//   node checks/run.ts clean-start    ./start from a fresh clone in an empty folder
//   node checks/run.ts chart-alerts   the checks of the chart's alerts, but for those on
//                                     checks/chart-alerts/pending.json, which are named at the end
//   node checks/run.ts chart-alerts pending   exactly those
//
// Exit code 0: everything it ran passed. 1: something was red, or could not be run. 2, from
// chart-alerts only: everything it ran passed, and checks are pending.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pending, PENDING_TAG } from './chart-alerts/pending.ts';
import { clinicId, SITE, SPA } from './lib/backend.ts';
import { backendAnswers, run, version } from './lib/docker.ts';
import { changedSince, git, root, RUN_FOLDER } from './lib/repo.ts';

const say = (words: string): void => void process.stdout.write(`${words}\n`);
const here = import.meta.dirname;
const [what = 'all', ...rest] = process.argv.slice(2);
const bin = (name: string): string => path.join(here, 'node_modules/.bin', name);
const step = (command: string, args: string[], env: NodeJS.ProcessEnv = {}): boolean =>
  spawnSync(command, args, { cwd: here, stdio: 'inherit', env: { ...process.env, ...env } })
    .status === 0;

interface Result {
  scenario: number;
  title: string;
  state: 'green' | 'RED' | 'not run';
}
const results: Result[] = [];
const troubles: string[] = [];

interface Suite {
  suites?: Suite[];
  specs?: {
    title: string;
    ok: boolean;
    tags: string[];
    tests: { results: { status: string }[] }[];
  }[];
}
/** One stage of scenarios in the browser; what Playwright printed for people stays on the screen. */
function stage(
  name: 'start-over' | 'scenarios' | 'no-server' | 'chart-alerts',
  only: string[] = [],
  choose: string[] = [],
): void {
  const report = path.join(RUN_FOLDER, `${name}.json`);
  rmSync(report, { force: true });
  const grep = only.length > 0 ? ['--grep', `@s(${only.join('|')})(?!\\d)`] : [];
  step(bin('playwright'), ['test', `--project=${name}`, '--trace', 'off', ...grep, ...choose], {
    O4_CHECK_STAGE: name,
  });
  if (!existsSync(report))
    return void troubles.push(`${name}: the browser checks did not run at all`);
  const read = JSON.parse(readFileSync(report, 'utf8')) as { suites: Suite[]; errors: unknown[] };
  if (read.errors.length > 0)
    troubles.push(`${name}: the browser checks could not be read or started`);
  const visit = (s: Suite): void => {
    for (const one of s.specs ?? []) {
      const ran = one.tests.some((t) => t.results.some((r) => r.status !== 'skipped'));
      const tag = one.tags.map((t) => /^@?s(\d+)$/.exec(t)?.[1]).find(Boolean);
      results.push({
        scenario: Number(tag ?? 0),
        title: one.title,
        state: !ran ? 'not run' : one.ok ? 'green' : 'RED',
      });
    }
    s.suites?.forEach(visit);
  };
  read.suites.forEach(visit);
}

function quick(): boolean {
  say('\n-- the checks’ own types');
  const typed = step(bin('tsc'), ['-p', '.']);
  if (!typed) troubles.push('the type check of checks/ failed');
  say('\n-- what needs no browser');
  const held = step(process.execPath, ['--test', '--test-reporter=spec', 'quick/*.test.ts']);
  if (!held) troubles.push('a check of checks/quick/ is red');
  return typed && held;
}

/** The site must be up, and be the site of this copy; otherwise the scenarios judge something else. */
async function ready(): Promise<boolean> {
  if (!(await backendAnswers(5))) {
    troubles.push(
      `the site or its test backend does not answer at ${SITE}. Run ./start first. The scenarios were NOT run`,
    );
    return false;
  }
  const loaded = await clinicId().then(
    () => true,
    () => false,
  );
  if (!loaded) {
    troubles.push(
      'the made-up data is not on the test backend (a start was cut off?). Run ./start-over, then ./check again. The scenarios were NOT run',
    );
    return false;
  }
  const running = await version();
  const known =
    spawnSync('git', ['cat-file', '-e', `${running.commit}^{commit}`], { cwd: root }).status === 0;
  const changed = known
    ? changedSince(running.commit)
    : ['(the running site’s commit is not in this copy)'];
  if (changed.length > 0 && !running.uncommitted) {
    troubles.push(
      `the running site was built from ${running.commit.slice(0, 10)}, and this copy differs (${changed.slice(0, 3).join(', ')}). Run ./start, then ./check again. The scenarios were NOT run`,
    );
    return false;
  }
  if (running.uncommitted)
    say('note: the running site was built with uncommitted changes; this result is for no commit.');
  say(`The running site: commit ${running.commit}, built ${running.built}`);
  return true;
}

/** Part 8, "Start": a fresh clone in an empty folder, started there. */
async function cleanStart(): Promise<void> {
  const folder = mkdtempSync(path.join(os.tmpdir(), 'o4-ampath-clean-'));
  try {
    const clone = path.join(folder, 'o4-ampath');
    git('clone', '--quiet', '--no-local', root, clone);
    const ended = await run('./start', clone);
    const last = ended.printed.trimEnd().split('\n').slice(-12).join('\n');
    const right =
      ended.status === 0 && ended.printed.includes(`${SITE}${SPA}`) && last.includes('Ready.');
    const answers = right && (await fetch(`${SITE}${SPA}/`)).status === 200;
    say(last);
    results.push({
      scenario: 0,
      title: 'Start: a fresh clone starts, ends with the address, and the address answers',
      state: answers ? 'green' : 'RED',
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** The chart's alerts: what needs no site; then those that are built, or exactly those that wait. */
async function chartAlerts(waiting: boolean): Promise<void> {
  if (!waiting) {
    say('\n-- the checks’ own types');
    if (!step(bin('tsc'), ['-p', '.'])) troubles.push('the type check of checks/ failed');
    say('\n-- the words, the mockups and the pending list');
    if (!step(process.execPath, ['--test', '--test-reporter=spec', 'chart-alerts/*.test.ts']))
      troubles.push('a check of checks/chart-alerts/words.test.ts is red');
  }
  const listed = spawnSync(
    bin('playwright'),
    ['test', '--project=chart-alerts', '--list', '--reporter=line', '--grep-invert', PENDING_TAG],
    { cwd: here, encoding: 'utf8' },
  );
  const built = listed.status === 0;
  if (!built && !`${listed.stdout}${listed.stderr}`.includes('No tests found'))
    troubles.push('the checks of the chart’s alerts could not be read');
  if (waiting ? pending.length === 0 : !built) {
    say(waiting ? 'No check is pending.' : 'No check of the chart’s alerts needs the site yet.');
    return;
  }
  if (await ready()) stage('chart-alerts', [], [waiting ? '--grep' : '--grep-invert', PENDING_TAG]);
}

rmSync(RUN_FOLDER, { recursive: true, force: true });
mkdirSync(RUN_FOLDER, { recursive: true });
const began = Date.now();
const notRun: string[] = [];
if (what === 'quick') {
  quick();
  notRun.push('the thirteen scenarios (./check)');
} else if (what === 'clean-start') await cleanStart();
else if (what === 'only' && rest.length > 0 && rest.every((n) => /^([1-9]|1[0-3])$/.test(n))) {
  if (await ready()) {
    const middle = rest.filter((n) => !['11', '13'].includes(n));
    if (rest.includes('13')) stage('start-over');
    if (middle.length > 0) stage('scenarios', middle);
    if (rest.includes('11')) stage('no-server');
  }
  notRun.push('everything but the scenarios asked for');
} else if (what === 'chart-alerts' && (rest.length === 0 || rest.join() === 'pending')) {
  await chartAlerts(rest.length > 0);
  notRun.push('the thirteen scenarios (./check)');
} else if (what === 'all') {
  quick();
  if (await ready()) {
    say(
      '\n-- scenario 13 first: ./start-over throws away what was entered on this computer’s test backend',
    );
    stage('start-over');
    if (await ready()) {
      say('\n-- scenarios 1 to 10 and 12');
      stage('scenarios');
      say('\n-- scenario 11: the test backend stopped, and started again');
      stage('no-server');
    }
  }
  notRun.push('a start from a clean folder (./check clean-start)');
  notRun.push('the chart’s alerts (./check chart-alerts)');
} else {
  say(
    'Usage: ./check guard | ./check quick | ./check | ./check only <scenario numbers> | ./check clean-start | ./check chart-alerts [pending]',
  );
  process.exit(64);
}

say('');
for (const r of results.sort((a, b) => a.scenario - b.scenario))
  say(`${r.state.padEnd(8)} ${r.title}`);
for (const n of [...new Set(results.map((r) => r.scenario))].filter(Boolean)) {
  const of = results.filter((r) => r.scenario === n);
  const green = of.filter((r) => r.state === 'green').length;
  say(
    `scenario ${String(n)}: ${green === of.length ? 'GREEN' : 'RED'} (${String(green)} of ${String(of.length)} checks green)`,
  );
}
const bad = results.filter((r) => r.state !== 'green').length;
for (const t of troubles) say(`TROUBLE: ${t}.`);
say(
  `check ${what}: ${bad + troubles.length === 0 ? 'everything it ran passed' : 'NOT passed'}; ${String(results.length - bad)} of ${String(results.length)} scenario checks green, ${String(Math.round((Date.now() - began) / 1000))} seconds. Not run: ${notRun.join('; ') || 'nothing'}.`,
);
const wait = what === 'chart-alerts' && rest.length === 0 ? pending : [];
if (wait.length > 0) {
  say(`${String(wait.length)} checks pending, not run (checks/chart-alerts/pending.json):`);
  for (const e of wait) say(`  ${e.id}: ${e.needs}`);
}
if (bad + troubles.length > 0) process.exit(1);
if (wait.length > 0) {
  say(
    'check chart-alerts: everything that ran passed; not a full pass while checks are pending (exit 2).',
  );
  process.exit(2);
}
process.exit(0);
