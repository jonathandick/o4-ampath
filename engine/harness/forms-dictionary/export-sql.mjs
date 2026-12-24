// Reads AMPATH's 2020 concept-dictionary export (metadata/latest-concepts.sql in
// AMPATH/ampath-openmrs-data-importer) one allow-listed table at a time.
// Only the concept tables below are ever parsed. Every other line of the file is skipped
// unread: the file also holds a concept_proposal table (free text typed at encounters) and
// stored procedures, which are not dictionary content and must never be opened.
import { readFileSync } from 'node:fs';

export const ALLOWED_TABLES = new Set([
  'concept',
  'concept_name',
  'concept_datatype',
  'concept_class',
  'concept_answer',
  'concept_numeric',
  'concept_set',
  'concept_reference_map',
  'concept_reference_term',
  'concept_reference_source',
]);

/** Parses one `VALUES (...),(...)` list into rows of strings; NULL becomes null. */
function parseTuples(s) {
  const out = [];
  let i = 0;
  const n = s.length;
  while (i < n) {
    if (s[i] !== '(') {
      i += 1;
      continue;
    }
    i += 1;
    const row = [];
    let cur = '';
    let quoted = false;
    let wasQuoted = false;
    while (i < n) {
      const c = s[i];
      if (quoted) {
        if (c === '\\') {
          const e = s[i + 1];
          cur += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e === '0' ? '' : e;
          i += 2;
          continue;
        }
        if (c === "'") {
          if (s[i + 1] === "'") {
            cur += "'";
            i += 2;
            continue;
          }
          quoted = false;
        } else cur += c;
      } else if (c === "'") {
        quoted = true;
        wasQuoted = true;
      } else if (c === ',' || c === ')') {
        row.push(!wasQuoted && cur.trim() === 'NULL' ? null : wasQuoted ? cur : cur.trim());
        cur = '';
        wasQuoted = false;
        if (c === ')') {
          i += 1;
          break;
        }
      } else cur += c;
      i += 1;
    }
    out.push(row);
  }
  return out;
}

/** Returns { tableName: rows[] } for the allow-listed tables only. */
export function readExport(path) {
  const tables = {};
  for (const t of ALLOWED_TABLES) tables[t] = [];
  const text = readFileSync(path, 'utf8');
  for (const line of text.split('\n')) {
    const m = /^(?:REPLACE|INSERT) INTO `([a-z_]+)` VALUES /.exec(line);
    if (!m || !ALLOWED_TABLES.has(m[1])) continue;
    tables[m[1]].push(...parseTuples(line.slice(m[0].length)));
  }
  return tables;
}
