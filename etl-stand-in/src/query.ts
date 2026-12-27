// AMPATH's query for the chart's reminders, put together from AMPATH's two report files as they
// are kept in ampath/. At AMPATH a framework of its server does this; that framework is not
// copied, so this small program of ours does it, and its output is kept beside it in
// clinical-reminder.sql, where a test makes it again and compares (query.test.ts).
//
// Every column, join, condition and ordering is the files' own text, word for word. Three things
// are ours, and the README lists them:
//   1. Where AMPATH's server pastes the day into the text ('{referenceDate}', quotation marks
//      and all), a "?" stands, and the day is BOUND as a value. So is the patient.
//   2. One row is asked for (limit 1), as AMPATH's route takes the first (the reminders page).
//   3. Of two columns with one name the later one wins when the row is read (row.ts).
import { readFileSync } from 'node:fs';

interface Column {
  type: 'simple_column' | 'derived_column';
  alias: string;
  column?: string;
  expressionOptions?: {
    expression?: string;
    caseOptions?: { condition: string; value: number }[];
  };
}
interface Source {
  table?: string;
  dataSet?: string;
  alias: string;
  join?: { type: string; joinCondition: string };
}
interface Report {
  name: string;
  sources: Source[];
  columns: Column[];
  indexDirectives?: { type: string; indexList: string[] }[];
  filters: {
    conditionJoinOperator: string;
    conditions: { conditionExpression: string; parameterName: string }[];
  };
  orderBy?: { columns: { column: string; order: string }[] };
}
export type Parameter = 'patientUuid' | 'referenceDate';
export interface Query {
  sql: string;
  /** Which value each "?" takes, in order. */
  parameters: Parameter[];
}

const kept = (file: string): Report =>
  JSON.parse(readFileSync(new URL(`../ampath/${file}`, import.meta.url), 'utf8')) as Report;
const PASTED = "'{referenceDate}'";

function select(report: Report, dataSets: Map<string, Report>, outer: boolean): Query {
  const parameters: Parameter[] = [];
  /** A piece of the files' text, with each pasted day bound in its place. */
  const text = (piece: string): string => {
    const parts = piece.split(PASTED);
    for (let i = 1; i < parts.length; i++) parameters.push('referenceDate');
    if (/[{}]/.test(parts.join('')))
      throw new Error(`a parameter this program does not know: ${piece}`);
    return parts.join('?');
  };
  const columns = report.columns.map((c) => {
    // Two columns (for reminders 21 and 22, not worked out here) give a list of conditions and
    // values in the place of an expression. How AMPATH's framework reads that was not read; here
    // it is read as the CASE its words spell.
    const cases = c.expressionOptions?.caseOptions;
    const what =
      c.type === 'simple_column'
        ? c.column
        : (c.expressionOptions?.expression ??
          (cases &&
            `CASE ${cases.map((o) => `WHEN ${o.condition} THEN ${String(Number(o.value))}`).join(' ')} END`));
    if (!what) throw new Error(`the column ${c.alias} of ${report.name} says nothing`);
    return `  ${text(what)} AS \`${c.alias}\``;
  });
  const from = report.sources.map((s, i) => {
    let what: string;
    if (s.dataSet) {
      const inner = dataSets.get(s.dataSet);
      if (!inner) throw new Error(`${report.name} uses ${s.dataSet}, which is not kept`);
      const made = select(inner, dataSets, false);
      parameters.push(...made.parameters);
      what = `(\n${made.sql}\n)`;
    } else what = text(s.table ?? '');
    const index =
      i === 0
        ? (report.indexDirectives ?? [])
            .map((d) => ` ${d.type.toUpperCase()} INDEX (${d.indexList.join(', ')})`)
            .join('')
        : '';
    if (!s.join) return `FROM ${what} \`${s.alias}\`${index}`;
    return `${s.join.type.toUpperCase()} JOIN ${what} \`${s.alias}\` ON (${text(s.join.joinCondition)})`;
  });
  const where = report.filters.conditions.map((c) => {
    if (c.parameterName !== 'patientUuid' && c.parameterName !== 'referenceDate')
      throw new Error(`a parameter this program does not know: ${c.parameterName}`);
    if (c.conditionExpression.split('?').length !== 2)
      throw new Error(`not one value in: ${c.conditionExpression}`);
    parameters.push(c.parameterName);
    return `(${c.conditionExpression})`;
  });
  const order = (report.orderBy?.columns ?? []).map((o) => `${o.column} ${o.order}`);
  return {
    sql: [
      'SELECT',
      columns.join(',\n'),
      ...from,
      `WHERE ${where.join(` ${report.filters.conditionJoinOperator} `)}`,
      ...(order.length > 0 ? [`ORDER BY ${order.join(', ')}`] : []),
      ...(outer ? ['LIMIT 1'] : []),
    ].join('\n'),
    parameters,
  };
}

/** The query, made from the kept files. */
export function makeQuery(): Query {
  const part = kept('labs-and-imaging-dataset-base.json');
  return select(kept('clinical-reminder-report.json'), new Map([[part.name, part]]), true);
}
/** Every table the query names, for the command that makes the missing ones, empty. */
export const tablesNamed = (sql: string): string[] =>
  [...new Set(sql.match(/\b(etl|amrs|predictions)\.\w+/g) ?? [])].sort();
