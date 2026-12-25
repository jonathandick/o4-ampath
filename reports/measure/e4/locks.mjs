// Sitting E4: who can open the store's file at the same time, tried on an empty file of its own.
// Not a measure of time.   node reports/measure/e4/locks.mjs FOLDER
import { DuckDBInstance } from "@duckdb/node-api";
import { execFileSync } from "node:child_process";

const [folder, mode] = process.argv.slice(2);
const file = `${folder}/locks.duckdb`;
const open = (access) =>
  DuckDBInstance.create(
    file,
    access === "read" ? { access_mode: "READ_ONLY" } : {},
  );
if (mode) {
  try {
    (await open(mode)).closeSync();
    console.log("opened");
  } catch (error) {
    console.log(
      `refused: ${String(error)
        .split("\n")[0]
        .replace(/\(PID.*/, "")}`,
    );
  }
} else {
  (await open("write")).closeSync();
  for (const first of ["write", "read"])
    for (const second of ["write", "read"]) {
      const held = await open(first);
      const said = execFileSync(
        "node",
        [new URL(import.meta.url).pathname, folder, second],
        { encoding: "utf8" },
      );
      console.log(
        `one program holds it to ${first}; another opens it to ${second}: ${said.trim()}`,
      );
      held.closeSync();
    }
}
