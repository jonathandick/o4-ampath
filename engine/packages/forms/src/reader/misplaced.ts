// The closed list of misplaced and misspelt settings (specs/o4-forms-s5-amendment.md, part 2,
// L1 to L16, with the owner's answers in part 0a and section 18a, item 4). A setting on the list
// is read at its right place, only when that place is empty, and is reported. Nothing off the
// list is read by likeness. The form's own object is not changed: what is read elsewhere is
// handed to the reader as something added, and what the file wrote is skipped and reported.

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

export interface Moves {
  /** Keys the reader does not read where they are written, with the report's words. */
  handled: Map<string, string>;
  /** Read as if written on this object. A copy: its keys are not counted a second time. */
  added: { name: string; value: Json; from: object; key: string }[];
  /** Keys on the list here in a form the list does not cover: held, as unknown. */
  unknown: Set<string>;
}

export interface Misplaced {
  of: (object: JsonObject) => Moves | undefined;
  /** True for an object the list made: the file does not have it, so its keys are not counted. */
  isCopy: (object: object) => boolean;
}

const isObject = (value: Json | undefined): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const empty = (value: Json | undefined): boolean =>
  value === undefined || (Array.isArray(value) && value.length === 0);
const has = (object: JsonObject, key: string): boolean => Object.hasOwn(object, key);

/** `holds`: the list is not read here, and each setting on it is held as unknown instead. */
export function misplacedSettings(file: JsonObject, holds = false): Misplaced {
  const moves = new WeakMap<object, Moves>();
  const copies = new WeakSet<object>();
  const of = (object: JsonObject): Moves => {
    let found = moves.get(object);
    if (!found) {
      found = { handled: new Map(), added: [], unknown: new Set() };
      moves.set(object, found);
    }
    return found;
  };
  const copy = (value: Json): Json => {
    if (Array.isArray(value)) {
      const list = value.map(copy);
      copies.add(list);
      return list;
    }
    if (!isObject(value)) return value;
    const made = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)]));
    copies.add(made);
    return made;
  };
  const nothing = 'It does nothing today.';
  /** Moves `from[key]` to `to[name]` when that place is empty; says so either way. */
  const move = (from: JsonObject, key: string, to: JsonObject, name: string, place: string) => {
    const value = from[key] as Json;
    const free = empty(to[name]) && !of(to).added.some((added) => added.name === name);
    const taken = free
      ? `It is read at \`${place}\`.`
      : `\`${place}\` is already filled, so this one is not read.`;
    of(from).handled.set(key, `\`${key}\` is written in the wrong place. ${taken} ${nothing}`);
    if (free && !empty(value)) of(to).added.push({ name, value: copy(value), from, key });
  };
  const leave = (from: JsonObject, key: string, why: string) =>
    of(from).handled.set(key, `\`${key}\` is not read: ${why}. ${nothing}`);

  const question = (q: JsonObject): void => {
    const options = isObject(q['questionOptions']) ? q['questionOptions'] : undefined;
    if (options) {
      for (const [key, name] of [
        ['validators', 'validators'],
        ['required', 'required'],
        ['type', 'type'],
        ['hide', 'hide'],
        ['readOnly', 'readOnly'],
        ['readonly', 'readOnly'],
      ] as const)
        if (has(options, key)) move(options, key, q, name, name);
      if (has(options, 'allowFutureDates')) futureDates(q, options);
      if (has(options, 'id'))
        leave(options, 'id', 'the question has its own `id`, and a second one is not used');
      for (const key of ['useMostRecentValue', 'autoPopulateWithMostRecentValue'])
        if (has(options, key))
          of(options).handled.set(
            key,
            `\`${key}\`: the most recent earlier value is shown beside the question with its date, and a button takes it; nothing is filled by itself. ${nothing}`,
          );
      const dated = options['shownDateOptions'];
      if (isObject(dated) && has(dated, 'hde'))
        move(dated, 'hde', dated, 'hide', 'shownDateOptions.hide');
      if (has(q, 'shownDateOptions'))
        move(
          q,
          'shownDateOptions',
          options,
          'shownDateOptions',
          'questionOptions.shownDateOptions',
        );
      if (has(q, 'rows')) move(q, 'rows', options, 'rows', 'questionOptions.rows');
    }
    if (has(q, 'readonly')) move(q, 'readonly', q, 'readOnly', 'readOnly');
    const hide = q['hide'];
    if (isObject(hide) && has(hide, 'hideExpressionWhen'))
      move(hide, 'hideExpressionWhen', hide, 'hideWhenExpression', 'hide.hideWhenExpression');
    if (has(q, 'validator')) {
      if (empty(q['validator'])) move(q, 'validator', q, 'validators', 'validators');
      else of(q).unknown.add('validator');
    }
    for (const check of Array.isArray(q['validators']) ? q['validators'] : []) {
      if (!isObject(check) || !has(check, 'allowFutureDate')) continue;
      const written = check['allowFutureDate'];
      if (written === 'false' || written === false)
        move(check, 'allowFutureDate', check, 'allowFutureDates', 'allowFutureDates');
      else if (written === 'true' || written === true)
        leave(check, 'allowFutureDate', 'read as meant it would accept a date in the future');
      else of(check).unknown.add('allowFutureDate');
    }
    for (const inner of Array.isArray(q['questions']) ? q['questions'] : [])
      if (isObject(inner)) question(inner);
  };

  /** L6: into the question's `date` check, which is added if there is none. */
  function futureDates(q: JsonObject, options: JsonObject): void {
    const value = options['allowFutureDates'] as Json;
    const checks = Array.isArray(q['validators']) ? q['validators'] : [];
    const date = checks.find(
      (each): each is JsonObject => isObject(each) && each['type'] === 'date',
    );
    const free =
      (value === 'false' || value === false) && (!date || !has(date, 'allowFutureDates'));
    const where = free
      ? 'It is read as `allowFutureDates` of the date check.'
      : 'The `allowFutureDates` of the date check holds, so this one is not read.';
    of(options).handled.set(
      'allowFutureDates',
      `\`allowFutureDates\` is written in the wrong place. ${where} ${nothing}`,
    );
    if (!free) return;
    const from = { from: options, key: 'allowFutureDates' };
    if (date) of(date).added.push({ name: 'allowFutureDates', value, ...from });
    else
      of(q).added.push({
        name: 'validators',
        value: copy([{ type: 'date', allowFutureDates: value }]),
        ...from,
      });
  }

  const section = (s: JsonObject): void => {
    const written = has(s, 'questionOptions');
    if (has(s, 'type')) {
      if (s['type'] === 'section' && !written)
        leave(s, 'type', 'this is a section, which it says already');
      else of(s).unknown.add('type');
    }
    if (has(s, 'id')) {
      if (!written) leave(s, 'id', 'a section is known by its label');
      else of(s).unknown.add('id');
    }
    for (const q of Array.isArray(s['questions']) ? s['questions'] : [])
      if (isObject(q)) question(q);
  };

  for (const page of Array.isArray(file['pages']) ? file['pages'] : [])
    if (isObject(page))
      for (const s of Array.isArray(page['sections']) ? page['sections'] : [])
        if (isObject(s)) section(s);

  const asUnknown = (found: Moves | undefined): Moves | undefined =>
    found && {
      handled: new Map(),
      added: [],
      unknown: new Set([...found.unknown, ...found.handled.keys()]),
    };
  return {
    of: (object) => (holds ? asUnknown(moves.get(object)) : moves.get(object)),
    isCopy: (object) => copies.has(object),
  };
}
