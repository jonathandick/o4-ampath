// Which concepts of a form the test backend holds: what decides whether a form that opens can also
// be saved here (scenario 12).
import { ask } from './backend.ts';
import { formFile, questionsOf } from './repo.ts';

const known = new Map<string, Promise<boolean>>();
let busy = 0;
const waiting: (() => void)[] = [];
/** Whether the backend has the concept, asked once for each, eight at a time. */
function has(concept: string): Promise<boolean> {
  const before = known.get(concept);
  if (before) return before;
  const asked = (async () => {
    if (busy >= 8) await new Promise<void>((go) => waiting.push(go));
    busy++;
    try {
      const { status } = await ask(
        'GET',
        `/concept/${encodeURIComponent(concept)}?v=custom:(uuid)`,
      );
      if (status !== 200 && status !== 404)
        throw new Error(`asking for concept ${concept}: ${String(status)}`);
      return status === 200;
    } finally {
      busy--;
      waiting.shift()?.();
    }
  })();
  known.set(concept, asked);
  return asked;
}
/** The concepts a form's questions, and their answers, name and the backend does not hold. */
export async function missing(file: string): Promise<{ questions: string[]; answers: string[] }> {
  const all = questionsOf(formFile(`${file}.json`)).map((q) => q.questionOptions ?? {});
  const questions = new Set(all.flatMap((o) => (o.concept ? [o.concept] : [])));
  const answers = new Set(
    all
      .flatMap((o) => [...(o.answers ?? []), ...(o.selectableOrders ?? [])].map((a) => a.concept))
      .filter(Boolean),
  );
  const lacking = async (ids: Set<string>) => {
    const held = await Promise.all([...ids].map(async (id) => [id, await has(id)] as const));
    return held.filter(([, there]) => !there).map(([id]) => id);
  };
  return { questions: await lacking(questions), answers: await lacking(answers) };
}
