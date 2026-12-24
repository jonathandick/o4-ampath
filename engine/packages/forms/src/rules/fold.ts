// Part C, step 3: fixed parts are folded before loops are looked for (decision 4). A part that is
// the same whatever is entered (`&& (false)`, `(true) || x`, two values written out compared) is
// worked out here, from the tree alone; nothing is executed and no patient is needed.
import type { RuleNode } from '../model/model.js';

/** Yes or no where the whole part is fixed; undefined where it depends on an answer. */
export function constantOf(node: RuleNode): boolean | undefined {
  switch (node.kind) {
    case 'value':
      return typeof node.value === 'boolean' ? node.value : undefined;
    case 'logic': {
      if (node.forValue) return undefined;
      const parts = node.parts.map(constantOf);
      if (node.op === 'not') return parts[0] === undefined ? undefined : !parts[0];
      if (node.op === 'and') {
        if (parts.some((part) => part === false)) return false;
        return parts.every((part) => part === true) ? true : undefined;
      }
      if (parts.some((part) => part === true)) return true;
      return parts.every((part) => part === false) ? false : undefined;
    }
    case 'ifThenElse': {
      const test = constantOf(node.test);
      if (test === undefined) return undefined;
      return constantOf(test ? node.then : node.else);
    }
    case 'comparison': {
      if (node.left.kind !== 'value' || node.right.kind !== 'value') return undefined;
      if (node.op === '===') return node.left.value === node.right.value;
      if (node.op === '!==') return node.left.value !== node.right.value;
      return undefined;
    }
    default:
      return undefined;
  }
}

/** The questions a rule can still depend on once its fixed parts are folded away: the ids, as written. */
export function liveNames(node: RuleNode): string[] {
  const names = new Set<string>();
  const visit = (part: RuleNode): void => {
    if (constantOf(part) !== undefined) return;
    switch (part.kind) {
      case 'questionValue':
        if (part.part !== 'myValue') names.add(part.name);
        return;
      case 'list':
        part.items.forEach(visit);
        return;
      case 'comparison':
        visit(part.left);
        visit(part.right);
        return;
      case 'tickBoxHolds':
        visit(part.list);
        visit(part.answer);
        return;
      case 'logic':
        for (const child of part.parts) if (constantOf(child) !== (part.op === 'and')) visit(child);
        return;
      case 'arithmetic':
        part.parts.forEach(visit);
        return;
      case 'ifThenElse': {
        const test = constantOf(part.test);
        if (test === undefined) {
          visit(part.test);
          visit(part.then);
          visit(part.else);
        } else visit(test ? part.then : part.else);
        return;
      }
      case 'helper':
        part.args.forEach(visit);
        return;
      case 'dateOperation':
        if (part.start) visit(part.start);
        for (const call of part.calls) call.args.forEach(visit);
        return;
      case 'lastVisitPart':
        if (part.of) visit(part.of);
        return;
      case 'listTest':
        visit(part.of);
        if (part.arg) visit(part.arg);
        return;
      case 'patternTest':
        visit(part.of);
        return;
      default:
        return;
    }
  };
  visit(node);
  return [...names];
}

/** Groups of questions that depend on each other in a ring (Tarjan). Self-edges are not rings here (H7). */
export function rings(edges: Map<string, Set<string>>, order: string[]): string[][] {
  let counter = 0;
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const found: string[][] = [];
  const connect = (id: string): void => {
    index.set(id, counter);
    low.set(id, counter);
    counter += 1;
    stack.push(id);
    onStack.add(id);
    for (const next of edges.get(id) ?? []) {
      if (next === id || !edges.has(next)) continue;
      if (!index.has(next)) {
        connect(next);
        low.set(id, Math.min(low.get(id) as number, low.get(next) as number));
      } else if (onStack.has(next)) {
        low.set(id, Math.min(low.get(id) as number, index.get(next) as number));
      }
    }
    if (low.get(id) === index.get(id)) {
      const ring: string[] = [];
      let top: string | undefined;
      do {
        top = stack.pop();
        if (top === undefined) break;
        onStack.delete(top);
        ring.push(top);
      } while (top !== id);
      if (ring.length > 1) found.push(ring.sort((a, b) => order.indexOf(a) - order.indexOf(b)));
    }
  };
  for (const id of order) if (!index.has(id)) connect(id);
  return found.sort((a, b) => order.indexOf(a[0] as string) - order.indexOf(b[0] as string));
}
