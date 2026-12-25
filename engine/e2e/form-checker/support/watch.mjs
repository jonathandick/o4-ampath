// Loaded before the command (`node --import`), this writes down what the command does outside
// itself: every request for the network, every file written, every program started. It also refuses
// the network, but for the one address it is told to let through. The command is not changed.
//
//   O4_WATCH_LOG      the file the record goes to, one line of JSON for each act
//   O4_WATCH_LET      an address (host:port) the command may reach; recorded all the same
//   O4_WATCH_MACHINE  "other": folders are listed backwards, the clock is years on, and chance
//                     gives other numbers, as on another computer on another day
import childProcess from 'node:child_process';
import dgram from 'node:dgram';
import dns from 'node:dns';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import net from 'node:net';
import process from 'node:process';

const log = process.env.O4_WATCH_LOG;
const append = fs.appendFileSync;
let recording = false;
const record = (act, what) => {
  if (recording || !log) return;
  recording = true;
  append(log, JSON.stringify({ act, what: String(what) }) + '\n');
  recording = false;
};
const before = (object, name, look) => {
  const real = object[name];
  if (typeof real !== 'function') return;
  object[name] = function (...args) {
    look(...args);
    return Reflect.apply(real, this, args);
  };
};

// ---- The network.
before(net.Socket.prototype, 'connect', (...args) => {
  const given = Array.isArray(args[0]) ? args[0][0] : args[0];
  const to =
    typeof given === 'object' && given !== null
      ? (given.path ?? `${given.host ?? 'localhost'}:${String(given.port)}`)
      : `${typeof args[1] === 'string' ? args[1] : 'localhost'}:${String(given)}`;
  record('network', to);
  if (to !== process.env.O4_WATCH_LET) throw new Error(`the network is refused here: ${to}`);
});
for (const object of [dns, dns.promises])
  for (const name of Object.keys(object))
    if (/^(lookup|resolve|reverse)/.test(name))
      before(object, name, (host) => {
        if (net.isIP(String(host)) === 0) record('network', `the address of ${String(host)}`);
      });
before(dgram, 'createSocket', () => record('network', 'a datagram'));

// ---- Files written, and programs started.
const writes =
  /^(writeFile|appendFile|truncate|rename|rm|rmdir|unlink|mkdir|mkdtemp|copyFile|cp|symlink|link|chmod|lchmod|chown|utimes|lutimes|createWriteStream)(Sync)?$/;
for (const object of [fs, fs.promises]) {
  for (const name of Object.keys(object))
    if (writes.test(name)) before(object, name, (...args) => record('write', args[0]));
  for (const name of ['open', 'openSync'])
    before(object, name, (file, flags) => {
      if (flags !== undefined && typeof flags !== 'function' && flags !== 'r' && flags !== 0)
        record('write', file);
    });
}
for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork'])
  before(childProcess, name, (command) => record('program', command));

// ---- Another computer, on another day.
if (process.env.O4_WATCH_MACHINE === 'other') {
  for (const name of ['readdirSync']) {
    const real = fs[name];
    fs[name] = (...args) => real(...args).reverse();
  }
  const readdir = fs.promises.readdir;
  fs.promises.readdir = async (...args) => (await readdir(...args)).reverse();
  const later = 4 * 365 * 24 * 3600 * 1000;
  const now = Date.now;
  Date.now = () => now() + later;
  const RealDate = Date;
  globalThis.Date = class extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(now() + later);
      else super(...args);
    }
  };
  Math.random = () => 0.42;
}
syncBuiltinESMExports();
