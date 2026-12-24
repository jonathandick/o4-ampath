// What sprint 9's checks on the Docker backend need (the design note, sections
// 21 and 22c). The data layer's calls are used by their stated names; the server is read with the
// checks' own requests.
import './requests.js';
import { restOk, type DataResult } from './backend.js';
import { BACKEND, data6 } from './s6-backend.js';

export interface ListedAnswer {
  concept: string;
  label: string;
}
type ConceptAnswers = (
  concepts: string[],
  backend?: typeof BACKEND,
) => Promise<DataResult<{ answers: Record<string, ListedAnswer[]> }>>;
/** `conceptAnswers(concepts)`, named by section 21 (S7-Kd, Ke); the backend comes last. */
export function conceptAnswers(concepts: string[]): ReturnType<ConceptAnswers> {
  const f = (data6 as unknown as { conceptAnswers?: ConceptAnswers }).conceptAnswers;
  if (typeof f !== 'function')
    throw new Error('the data layer has no conceptAnswers (section 21, S7-Kd)');
  return f(concepts, BACKEND);
}

interface RawConcept {
  answers?: { uuid: string; display: string }[];
}
/** The answers a concept has by the server's full record of it, in its order. */
export async function listOf(concept: string): Promise<ListedAnswer[]> {
  const { answers } = await restOk<RawConcept>(
    'GET',
    `/concept/${concept}?v=custom:(answers:full)`,
  );
  return (answers ?? []).map((a) => ({ concept: a.uuid, label: a.display }));
}

/** A made-up coded concept with three answers, the second of them retired; all removed after. */
export async function withRetiredAnswer<T>(
  fn: (made: { concept: string; before: string[]; kept: string[]; retired: string }) => Promise<T>,
): Promise<T> {
  const named = async (route: string, name: string): Promise<string> => {
    const { results } = await restOk<{ results: { uuid: string; display: string }[] }>(
      'GET',
      `${route}?v=custom:(uuid,display)&limit=100`,
    );
    const found = results.find((r) => r.display === name);
    if (!found) throw new Error(`the server has no ${name} at ${route}`);
    return found.uuid;
  };
  const [none, coded, conceptClass] = await Promise.all([
    named('/conceptdatatype', 'N/A'),
    named('/conceptdatatype', 'Coded'),
    named('/conceptclass', 'Misc'),
  ]);
  const mark = `${String(Date.now())} ${Math.random().toString(36).slice(2, 8)}`;
  const made: string[] = [];
  const make = async (name: string, datatype: string, answers: string[] = []): Promise<string> => {
    const { uuid } = await restOk<{ uuid: string }>('POST', '/concept', {
      names: [
        {
          name: `Made up for the forms checks: ${name} ${mark}`,
          locale: 'en',
          conceptNameType: 'FULLY_SPECIFIED',
        },
      ],
      datatype,
      conceptClass,
      answers,
    });
    made.push(uuid);
    return uuid;
  };
  try {
    const first = await make('first answer', none);
    const second = await make('second answer', none);
    const third = await make('third answer', none);
    const concept = await make('question', coded, [first, second, third]);
    const before = (await listOf(concept)).map((a) => a.concept);
    await restOk('DELETE', `/concept/${second}?reason=made+up`);
    return await fn({ concept, before, kept: [first, third], retired: second });
  } finally {
    // The question goes first: an answer still named by a question is not removed.
    for (const uuid of made.reverse()) await restOk('DELETE', `/concept/${uuid}?purge=true`);
  }
}
