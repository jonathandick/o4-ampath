// One component for each kind of question triage uses (section 16, item 7). A question draws
// itself from its own state in the store and is drawn again only when that state changes.
import React from 'react';
import { Button, Checkbox, Select, SelectItem, TextArea, TextInput } from '@carbon/react';
import {
  returnDate,
  type ConceptAnswer,
  type Question,
  type QuestionState,
  type Value,
} from '@o4/forms';
import type { FormCalls, Named } from './calls.ts';
import { dayOf, type FormStore } from './store.ts';
import { WORDS } from './words.ts';
import { DiagnosisQuestion, OrdersQuestion, SearchedQuestion } from './choosing.ts';

type Props = Record<string, unknown>;
/** `React.createElement`, loosely typed: Carbon's own prop types differ between its versions. */
export const h = React.createElement as unknown as (
  type: unknown,
  props?: Props | null,
  ...children: React.ReactNode[]
) => React.ReactElement;

export interface QuestionContext {
  store: FormStore;
  /** True once Save has been pressed: every refusal is then shown, touched or not. */
  showAll: boolean;
  /** Today, `YYYY-MM-DD`. */
  today: string;
  /** The choices of a searched list, by question id (the provider, the location). */
  choices: Record<string, Named[]>;
  /** The question that saves as the encounter's date, if the form has one. */
  dateQuestion?: string;
  /** In an edit: the concepts whose answer is judged by the range saved with it, not today's. */
  heldRanged?: ReadonlySet<string>;
  /** In an edit: the saved encounter's provider. */
  providerWas?: string | undefined;
  /** The data layer's search for diagnoses (sprint 6); absent, the list cannot be searched. */
  searchDiagnoses?: (
    words: string,
  ) => Promise<{ ok: true; found: Named[]; more?: boolean } | { ok: false }>;
  searchDiagnosesInParts?: FormCalls['searchDiagnosesInParts'];
  searchConcepts?: FormCalls['searchConcepts'];
  searchLocations?: FormCalls['searchLocations'];
  searchConceptsInParts?: FormCalls['searchConceptsInParts'];
  /** By concept: the answers the server lists, for a question that writes none (S7-Kd, Ke). */
  serverAnswers: Record<string, readonly ConceptAnswer[] | 'failed'>;
  /** Asks for one concept's answers again. */
  askAnswers: (concept: string) => void;
  /** By question id: the label a form file writes on a button of its own. */
  buttonLabels: Record<string, string>;
  /** By question id: the panel a button names. */
  panels: Record<string, string>;
  /** Why no panel can be opened from this form now, in words; absent, one can. */
  panelsOff?: string;
  /** Opens a panel for this patient and visit; absent where the site cannot. */
  openPanel?: (name: string) => Promise<'closed' | 'refused'>;
  /** A refusal the save's plan gave, by address, shown on its row until the next change. */
  planStops: Record<string, { kind: string; message: string }>;
  /** The names of chosen concepts, as searched for or as the saved encounter gave them. */
  names: Map<string, string>;
  /** Says these words once in the form's announcing region. */
  announce: (words: string) => void;
  /** The person's record as it was at opening, by question id. */
  record: Record<string, { value: string; display: string }>;
  /** In an edit of an earlier visit, that visit's day. */
  recordAsOf?: string;
  /** The saved encounter's orders, by test. */
  heldOrders: ReadonlyMap<string, { orderNumber: string; begun: boolean }>;
  /** Why an order question stopped the last save, by question id. */
  orderStops: Record<string, string>;
  /** True for a form not yet saved. */
  newForm: boolean;
  /** Whether the form file says which sections start open: its headings then fold (S7-Kj). */
  folds: boolean;
  startsFolded: boolean;
  /** The concepts whose answer the server keeps as text: a number box on one holds text. */
  textConcepts: ReadonlySet<string>;
  /** In an edit: the saved encounter's own day, `YYYY-MM-DD`. */
  savedDay?: string;
  /** A question's address without its row. */
  keyOf: (question: Question) => string;
  /** A question's label as the form writes it, by its address; '' where it has none. */
  labelAt: (address: string) => string;
  /**
   * Asked before a panel is opened: `at` is null while the visit is open, and the clock time it
   * was ended at where it has been; null where the server does not answer. Absent, nothing is asked.
   */
  visitEndedAt?: () => Promise<{ at: string | null } | null>;
}

// A press that is under way: a line drawn while the mouse or a finger is down would move what is
// pressed from under it, and the press would be lost. What would be drawn waits for the release.
let held = false;
let waiting: (() => void)[] = [];
export function pressStarted(): void {
  held = true;
}
export function pressEnded(): void {
  held = false;
  const due = waiting;
  waiting = [];
  for (const each of due) each();
}
const afterPress = (then: () => void): void => {
  if (held) waiting.push(then);
  else then();
};

/** When a note was written, by the browser's clock: "today, 09:10", or "22 Dec 2026, 09:10". */
export function noteWhenWords(instant: string, now: Date = new Date()): string {
  const at = new Date(instant.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  if (Number.isNaN(at.getTime())) return '';
  const pad = (n: number): string => String(n).padStart(2, '0');
  const day = (d: Date): string =>
    `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const clock = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
  return day(at) === day(now) ? `today, ${clock}` : `${dayWords(day(at))}, ${clock}`;
}

/** `2026-12-21T10:35` as `21 Dec 2026, 10:35`; anything else as it is. */
export function momentWords(value: string): string {
  const found = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value);
  return found ? `${dayWords(found[1] ?? '')}, ${found[2] ?? ''}` : value;
}

/** `2026-09-01` as `1 Sep 2026`. */
export function dayWords(day: string): string {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const found = /^(\d{4})-(\d{2})-(\d{2})/.exec(day);
  return found
    ? `${String(Number(found[3]))} ${months[Number(found[2]) - 1] ?? ''} ${found[1] ?? ''}`
    : day;
}

const markId = (address: string): string => `${inputId(address)}-fill`;
const ruleAlertId = (address: string): string => `${inputId(address)}-alert`;
const errorId = (address: string): string => `${inputId(address)}-error-msg`;
const helpId = (address: string): string => `${inputId(address)}-help`;
const eitherWayId = (address: string): string => `${inputId(address)}-either`;
const dateLineId = (address: string): string => `${inputId(address)}-date-line`;

/** True where the encounter's date is drawn as a list, which can hold no day. */
const isDateList = (question: Question, state: QuestionState): boolean => {
  if (question.save !== 'encounterDatetime') return false;
  const drawn = componentFor(question, state);
  return drawn === OneChoice || drawn === ServerChoice;
};

/** What the input is described by: its refusal shown, its fill mark, its rule's alert. */
function describing(props: KindProps): Props {
  const { state, context, refusal } = props;
  const ids = [
    props.question.settings.help === undefined ? '' : helpId(state.address),
    refusal['invalid'] === true ? errorId(state.address) : '',
    isDateList(props.question, state) ? dateLineId(state.address) : '',
    context.store.filled().some((each) => each.address === state.address)
      ? markId(state.address)
      : '',
    state.ruleAlert !== undefined ? ruleAlertId(state.address) : '',
    state.eitherWay === true ? eitherWayId(state.address) : '',
  ].filter((each) => each !== '');
  return ids.length === 0 ? {} : { 'aria-describedby': ids.join(' ') };
}

/** The id of a question's input on the page. */
export const inputId = (address: string): string => `o4q-${address}`;

function useQuestion(store: FormStore, address: string): QuestionState | undefined {
  return React.useSyncExternalStore(
    (listener) => store.subscribe(address, listener),
    () => store.question(address),
  );
}

const isEmptyValue = (value: Value): boolean =>
  value === null || value === '' || (Array.isArray(value) && value.length === 0);

/**
 * Required by the form's own `required`, or now by a rule: the answer is empty and the empty answer
 * is refused (S7-H1, step 1).
 */
export const isRequired = (question: Question, state: QuestionState): boolean =>
  question.settings.required === true ||
  (state.enterable &&
    isEmptyValue(state.value) &&
    state.refused.some((each) => each.kind === 'required' || each.kind === 'check'));

/** The facility picker: an observation whose answer is a place (section 21a, A3). */
const isPlacePicker = (question: Question): boolean =>
  question.save === 'obs' && question.kind === 'encounter-location';

/** The day a return-date button gives, `YYYY-MM-DD`, counted from the visit's day. */
function returnDay(visit: string, n: number, unit: 'days' | 'weeks', today: string): string {
  const day = dayOf(visit) ?? dayOf(today);
  if (!day) return visit;
  const got = returnDate(day, n, unit);
  return `${String(got.year)}-${String(got.month).padStart(2, '0')}-${String(got.day).padStart(2, '0')}`;
}

/** A calculated answer: a value was worked out, or the question is closed for working one out. */
const isCalculated = (state: QuestionState): boolean =>
  state.calculation !== undefined && (state.calculation.outcome === 'value' || !state.enterable);

export function label(question: Question, state: QuestionState): React.ReactNode {
  const words = question.label.trim().replace(/:$/, '');
  const unit = question.settings.unit;
  const text = unit === undefined ? words : `${words} (${unit})`;
  // A label that says it itself is not told it twice.
  const required = /\(required\)/i.test(text) ? '' : ` ${WORDS.required}`;
  const notSaved = state.shownNotSaved === true;
  return h(
    React.Fragment,
    null,
    text,
    isRequired(question, state) && h('span', { 'data-o4-tag': 'required' }, required),
    isCalculated(state) && h('span', { 'data-o4-tag': 'calculated' }, ` ${WORDS.calculated}`),
    notSaved && h('span', { 'data-o4-tag': 'notSaved' }, ` ${WORDS.shownNotSaved}`),
  );
}

/** The answers a question offers: its own, or else those the server lists for its concept. */
function answersOf(
  question: Question,
  context: QuestionContext,
): { concept: string; label: string }[] {
  if (question.answers.length > 0) return question.answers;
  const listed = context.serverAnswers[question.concept ?? ''];
  return listed === undefined || listed === 'failed' ? [] : [...listed];
}

/**
 * The choices of a list whose answers are numbers (the dose): each number and the words the form
 * gives it, in the form's order. The answer held is the number.
 */
export function numberChoices(
  question: Question,
): readonly { value: number; label: string }[] | undefined {
  return question.settings.numberChoices;
}

/** The value of a question as a person reads it: a coded answer by its label or name, never its id. */
function shownValue(question: Question, value: Value, context: QuestionContext): string {
  if (value === null) return '';
  const choice = numberChoices(question)?.find((each) => each.value === value);
  if (choice) return choice.label;
  if (Array.isArray(value))
    return value.map((each) => shownValue(question, each, context)).join(', ');
  if (question.kind === 'datetime' && typeof value === 'string') return momentWords(value);
  const answer = answersOf(question, context).find((each) => each.concept === value);
  return answer ? answer.label : (context.names.get(String(value)) ?? String(value));
}

export interface KindProps {
  question: Question;
  state: QuestionState;
  context: QuestionContext;
  /** What Carbon's control takes for a refusal shown: `invalid` and `invalidText`, or nothing. */
  refusal: Props;
  touch: () => void;
}

export function common(props: KindProps): Props {
  const { question, state } = props;
  return {
    id: inputId(state.address),
    'data-o4-input': '',
    // With help text the label is drawn above it by the row, and the control's own is empty.
    ...(question.settings.help === undefined
      ? { labelText: label(question, state) }
      : { labelText: '', hideLabel: true }),
    onBlur: props.touch,
    ...(question.settings.required === true ? { required: true } : {}),
    ...(isRequired(question, state) ? { 'aria-required': 'true' } : {}),
    ...props.refusal,
    // Carbon names a refusal's message by `aria-errormessage`, which axe accepts only for a
    // message that is announced or described: the input also names it as its description.
    ...describing(props),
  };
}

/** A number: typed as text, held as a number. Text that is not a number is refused here. */
function NumberQuestion(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  // Where the server keeps the answer as text, what was typed is held and shown as typed, so that
  // a first 0 stays.
  const textual = context.textConcepts.has(question.concept?.toLowerCase() ?? '');
  const held: number | string | null =
    textual && typeof state.value === 'string'
      ? state.value
      : typeof state.value === 'number'
        ? textual
          ? String(state.value)
          : state.value
        : null;
  const [text, setText] = React.useState(held === null ? '' : String(held));
  const typed = text.trim() === '' ? null : Number(text);
  const notANumber = typed !== null && !Number.isFinite(typed);
  const said = typed === null ? null : textual ? text.trim() : typed;
  // The store's value wins when it is not what the text says (an edit opened, a value cleared).
  // A value put from outside (the last value's button) wins over text that is not a number too.
  if ((!notANumber || held !== null) && said !== held) setText(held === null ? '' : String(held));
  return h(TextInput, {
    ...common(props),
    type: 'text',
    inputMode: 'decimal',
    autoComplete: 'off',
    value: text,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      setText(next);
      const number = next.trim() === '' ? null : Number(next);
      context.store.set(
        state.address,
        number !== null && Number.isFinite(number) ? (textual ? next.trim() : number) : null,
      );
    },
    ...(notANumber
      ? {
          invalid: true,
          invalidText: h('span', { 'data-o4-refusal': 'notANumber' }, WORDS.notANumber),
        }
      : {}),
  });
}

/** Why an answer is not worked out, in the nurse's words: by the question's label, never its id. */
function reasonWords(calculation: object, context: QuestionContext): string {
  const { cause } = calculation as { cause?: { kind: string; question?: string } };
  if (cause?.kind === 'empty') {
    const label = context.labelAt(cause.question ?? '').replace(/:$/, '');
    return label === '' ? WORDS.needsUnnamed : WORDS.needsNamed(label);
  }
  if (cause?.kind === 'divisionByZero') return WORDS.divisionByZero;
  if (cause?.kind === 'outsideTable') return WORDS.outsideTable;
  return WORDS.notWorkedOut;
}

/** A time of day, typed as text: what is not a time is refused by the core, at the question. */
function TimeQuestion(props: KindProps): React.ReactElement {
  const { state, context } = props;
  return h(TextInput, {
    ...common(props),
    type: 'text',
    autoComplete: 'off',
    value: typeof state.value === 'string' ? state.value : '',
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      context.store.set(state.address, event.target.value === '' ? null : event.target.value);
    },
  });
}

/**
 * A date with a time: the day's box and the time's box, each as the screen draws it elsewhere, and
 * one answer, `YYYY-MM-DDTHH:MM`. With one box empty the answer is half of that, which the state
 * refuses. The question counts as touched when the focus leaves both.
 */
function DateTimeQuestion(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const held = typeof state.value === 'string' ? state.value : '';
  const at = held.indexOf('T');
  const day = at < 0 ? held : held.slice(0, at);
  const time = at < 0 ? '' : held.slice(at + 1);
  const put = (nextDay: string, nextTime: string): void => {
    const next = nextTime === '' ? nextDay : `${nextDay}T${nextTime}`;
    context.store.set(state.address, next === '' ? null : next);
  };
  const id = inputId(state.address);
  const invalid = props.refusal['invalid'] === true;
  return h(
    'div',
    {
      'data-o4-moment': '',
      style: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
      onBlur: (event: React.FocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) props.touch();
      },
    },
    h(TextInput, {
      ...common(props),
      onBlur: undefined,
      type: 'date',
      value: day,
      ...(question.settings.allowFutureDates === false ? { max: context.today } : {}),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        put(event.target.value, time);
      },
    }),
    h(TextInput, {
      id: `${id}-time`,
      'data-o4-input': '',
      type: 'text',
      autoComplete: 'off',
      labelText: WORDS.timeOf(question.label.trim().replace(/:$/, '')),
      value: time,
      ...(isRequired(question, state) ? { 'aria-required': 'true' } : {}),
      // The refusal is said once, under the day's box; this one points to it.
      ...(invalid ? { 'aria-invalid': true, 'aria-describedby': errorId(state.address) } : {}),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        put(day, event.target.value);
      },
    }),
  );
}

/** Calculated, or read-only: shown as a value that cannot be typed into but can be reached. */
function ReadOnlyQuestion(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const because =
    state.calculation?.outcome === 'notCalculated'
      ? reasonWords(state.calculation, context)
      : undefined;
  // Not the form's own to work out, and not written read-only: a rule or setting disables it.
  const disabled = state.calculation === undefined && question.settings.readOnly !== true;
  const disabledWords = !disabled
    ? undefined
    : context.store.wasEmptied(state.address)
      ? WORDS.emptiedByRule
      : state.value === null
        ? WORDS.disabledEmpty
        : WORDS.disabledKept;
  return h(TextInput, {
    ...common(props),
    type: 'text',
    readOnly: true,
    value:
      because !== undefined || (state.calculation !== undefined && state.value === null)
        ? WORDS.notCalculated
        : shownValue(question, state.value, context),
    onChange: () => undefined,
    ...(because !== undefined
      ? { helperText: h('span', { 'data-o4-not-calculated-because': '' }, because) }
      : disabledWords === undefined
        ? {}
        : { helperText: disabledWords }),
  });
}

function OneChoice(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const listed = context.choices[question.id];
  const numbers = numberChoices(question);
  const options =
    listed?.map((each) => ({ value: each.uuid, text: each.display })) ??
    numbers?.map((each) => ({ value: String(each.value), text: each.label })) ??
    answersOf(question, context).map((each) => ({ value: each.concept, text: each.label }));
  // Carbon's Select writes its own `aria-describedby` over the one handed to it.
  const described = describing(props)['aria-describedby'];
  React.useLayoutEffect(() => {
    const el = document.getElementById(inputId(state.address));
    if (typeof described === 'string') el?.setAttribute('aria-describedby', described);
  });
  return h(
    Select,
    {
      ...common(props),
      value:
        typeof state.value === 'string'
          ? state.value
          : numbers !== undefined && typeof state.value === 'number'
            ? String(state.value)
            : '',
      onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
        const { value } = event.target;
        context.store.set(
          state.address,
          value === '' ? null : numbers === undefined ? value : Number(value),
        );
      },
    },
    h(SelectItem, { value: '', text: WORDS.choose }),
    ...options.map((each) =>
      h(SelectItem, {
        key: each.value,
        value: each.value,
        text: each.text,
        ...(state.greyed?.includes(each.value) ? { disabled: true } : {}),
      }),
    ),
  );
}

function TickBoxes(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const ticked = Array.isArray(state.value) ? state.value : [];
  const shown = props.refusal['invalidText'] as React.ReactNode;
  const greyed = state.greyed ?? [];
  const named = (concept: string): string =>
    answersOf(question, context).find((each) => each.concept === concept)?.label ?? concept;
  // The ticks the last change cleared here, in words; gone again at the next change anywhere.
  const clearedWords = React.useSyncExternalStore(
    (listener) => context.store.subscribeAll(listener),
    () =>
      context.store
        .lastCleared()
        .filter((each) => each.why === 'excluded' && each.address === state.address)
        .map((each) =>
          WORDS.clearedExcluded(
            named(each.answer ?? ''),
            (each.by ?? []).map((one) => `"${named(one)}"`).join(' and '),
          ),
        )
        .join(' '),
  );
  return h(
    'fieldset',
    {
      className: 'cds--fieldset',
      id: inputId(state.address),
      onBlur: props.touch,
      ...describing(props),
    },
    h('legend', { className: 'cds--label' }, label(question, state)),
    ...answersOf(question, context).map((answer) =>
      h(Checkbox, {
        key: answer.concept,
        id: `${inputId(state.address)}-${answer.concept}`,
        'data-o4-input': '',
        'data-o4-answer': answer.concept,
        labelText: answer.label,
        checked: ticked.includes(answer.concept),
        // Greyed: its own rule says it cannot be chosen now. The browser's own `disabled`, so
        // neither the mouse nor the space bar ticks it, and it is read out as unavailable.
        disabled: greyed.includes(answer.concept),
        ...(greyed.includes(answer.concept) ? { 'data-o4-greyed': '' } : {}),
        onChange: (_: unknown, change: { checked: boolean }) => {
          // Kept in the order ticked: that is the order the ticks are saved in.
          const next = change.checked
            ? [...ticked.filter((each) => each !== answer.concept), answer.concept]
            : ticked.filter((each) => each !== answer.concept);
          context.store.set(state.address, next.length === 0 ? null : next);
        },
      }),
    ),
    shown !== undefined &&
      h('div', { id: errorId(state.address), className: 'cds--form-requirement' }, shown),
    h(
      'div',
      {
        role: 'status',
        'data-o4-cleared': 'excluded',
        className: 'cds--form__helper-text',
      },
      clearedWords,
    ),
  );
}

function DateQuestion(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const input = h(TextInput, {
    ...common(props),
    type: 'date',
    value: typeof state.value === 'string' ? state.value : '',
    ...(question.settings.allowFutureDates === false ? { max: context.today } : {}),
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      context.store.set(state.address, event.target.value === '' ? null : event.target.value);
    },
  });
  const listed = question.settings.returnDates;
  if (listed === undefined || listed.unit === 'neither') return input;
  return h(
    React.Fragment,
    null,
    input,
    h(
      'div',
      { style: { display: 'flex', flexWrap: 'wrap', gap: '0.25rem' } },
      ...listed.numbers.map((n) =>
        h(
          Button,
          {
            key: String(n),
            kind: 'ghost',
            size: 'sm',
            type: 'button',
            'data-o4-action': 'returnDate',
            'data-o4-number': String(n),
            'data-o4-unit': listed.unit,
            // Counted from the visit's date as it is now, and set once: it does not move after.
            onClick: () => {
              const visit =
                context.dateQuestion === undefined
                  ? undefined
                  : context.store.answers()[context.dateQuestion];
              context.store.set(
                state.address,
                returnDay(
                  typeof visit === 'string' ? visit : context.today,
                  n,
                  listed.unit,
                  context.today,
                ),
              );
              props.touch();
            },
          },
          WORDS.returnButton(n, listed.unit),
        ),
      ),
    ),
  );
}

/** A question that writes no answers: a drop-down of those the server lists for its concept. */
function ServerChoice(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const listed = context.serverAnswers[question.concept ?? ''];
  if (Array.isArray(listed) && listed.length > 0) return h(OneChoice, { ...props });
  const failed = listed === 'failed';
  return h(
    'div',
    { id: inputId(state.address), tabIndex: -1 },
    h('p', { className: 'cds--label' }, label(question, state)),
    h(
      'div',
      { 'data-o4-list': failed ? 'failed' : 'empty' },
      h(
        'p',
        { role: 'status', className: 'cds--form__helper-text' },
        failed ? WORDS.answersFailed : WORDS.noAnswers,
      ),
      failed
        ? h(
            Button,
            {
              kind: 'tertiary',
              size: 'sm',
              type: 'button',
              'data-o4-action': 'tryAgain',
              onClick: () => {
                context.askAnswers(question.concept ?? '');
              },
            },
            WORDS.tryAgain,
          )
        : null,
    ),
  );
}

/**
 * The panels a button may open: a closed list. The reader holds the same one, for its report.
 */
export const PANELS: readonly string[] = ['order-basket', 'add-drug-order', 'add-lab-order'];

/** Focuses the button once the form is in sight again: it may still be hidden as the panel goes. */
function focusOnReturn(button: React.RefObject<HTMLButtonElement | null>, tries: number): void {
  const element = button.current;
  if (!element) return;
  element.focus();
  if (document.activeElement !== element && tries > 0)
    setTimeout(() => {
      focusOnReturn(button, tries - 1);
    }, 50);
}

/** A button that opens a panel of the patient's chart; off, with a line, where it cannot (S8-Pa). */
function Launcher(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const [failed, setFailed] = React.useState(false);
  const [ended, setEnded] = React.useState<string | null>(null);
  const button = React.useRef<HTMLButtonElement | null>(null);
  const name = context.panels[question.id] ?? '';
  const { openPanel } = context;
  const off =
    !PANELS.includes(name) || openPanel === undefined ? WORDS.panelNotHere : context.panelsOff;
  const lineId = `${inputId(state.address)}-panel`;
  const press = async (): Promise<void> => {
    if (off !== undefined || openPanel === undefined) return;
    setFailed(false);
    setEnded(null);
    if (context.visitEndedAt !== undefined) {
      const visit = await context.visitEndedAt();
      if (visit === null) {
        setFailed(true);
        return;
      }
      if (visit.at !== null) {
        setEnded(visit.at);
        return;
      }
    }
    let answer: 'closed' | 'refused';
    try {
      answer = await openPanel(name);
    } catch {
      answer = 'refused';
    }
    if (answer === 'refused') setFailed(true);
    else
      setTimeout(() => {
        focusOnReturn(button, 20);
      }, 0);
  };
  return h(
    'div',
    null,
    h('p', { className: 'cds--label' }, label(question, state)),
    h(
      Button,
      {
        ref: button,
        id: inputId(state.address),
        kind: 'tertiary',
        size: 'sm',
        type: 'button',
        disabled: off !== undefined,
        'data-o4-action': 'prescribe',
        'aria-describedby': lineId,
        onClick: () => {
          void press();
        },
      },
      context.buttonLabels[question.id] ?? question.label.trim().replace(/:$/, ''),
    ),
    h('p', { id: lineId, className: 'cds--form__helper-text' }, off ?? WORDS.panelOpens),
    h(
      'p',
      { role: 'status', style: { fontWeight: 600 } },
      ended !== null ? WORDS.visitEndedPanel(ended) : failed ? WORDS.panelFailed : '',
    ),
  );
}

/** A question whose list is kept on another server: no input, and said so (S7-Fk). */
function NotKeptHere(props: KindProps): React.ReactElement {
  const { question, state } = props;
  return h(
    'div',
    { id: inputId(state.address), 'data-o4-not-kept-here': '' },
    h('p', { className: 'cds--label' }, label(question, state)),
    h('p', { className: 'cds--form__helper-text' }, WORDS.notKeptHere),
  );
}

/** A place, searched for; text the server holds that is no place is kept and said to be none. */
function PlaceQuestion(props: KindProps): React.ReactElement {
  const { state, context } = props;
  const text = typeof state.value === 'string' ? state.value : '';
  return h(
    React.Fragment,
    null,
    h(SearchedQuestion, { ...props }),
    state.notAPlace === true
      ? h(
          'p',
          { 'data-o4-not-a-place': '', style: { fontWeight: 600 } },
          WORDS.notAPlace(context.names.get(text) ?? text),
        )
      : null,
  );
}

function LongText(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  return h(TextArea, {
    ...common(props),
    rows: question.settings.rows ?? 3,
    value: typeof state.value === 'string' ? state.value : '',
    onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      context.store.set(state.address, event.target.value === '' ? null : event.target.value);
    },
  });
}

/**
 * The rows of a list of questions, those of a holder under its label. The label is a heading and
 * no more: it takes no answer, and is drawn while one of its questions is shown.
 */
export function underHeadings(
  questions: Question[],
  context: QuestionContext,
  /** The rows the questions are in, as their addresses end. */
  row: string,
  draw: (question: Question, at: number) => React.ReactNode,
  depth = 0,
): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  for (let at = 0; at < questions.length; ) {
    const question = questions[at] as Question;
    const holder = question.holders?.[depth];
    if (!holder) {
      out.push(draw(question, at));
      at += 1;
      continue;
    }
    const from = at;
    while (questions[at]?.holders?.[depth] === holder) at += 1;
    const inside = questions.slice(from, at);
    out.push(
      h(
        HolderBlock,
        {
          key: `holder-${context.keyOf(question)}`,
          label: holder.label,
          questions: inside,
          context,
          row,
        },
        ...underHeadings(inside, context, row, (each, i) => draw(each, from + i), depth + 1),
      ),
    );
  }
  return out;
}

function HolderBlock(props: {
  label: string;
  questions: Question[];
  context: QuestionContext;
  row: string;
  children?: React.ReactNode;
}): React.ReactElement {
  const { context, row } = props;
  const anyShown = React.useSyncExternalStore(
    (listener) => context.store.subscribeAll(listener),
    () =>
      props.questions.some(
        (question) => context.store.question(`${context.keyOf(question)}${row}`)?.shown === true,
      ),
  );
  return h(
    'div',
    { 'data-o4-holder': props.label },
    anyShown ? h('h5', { style: { marginBlockEnd: '0.75rem' } }, props.label) : null,
    props.children,
  );
}

/** A group that does not repeat: its questions, each a row of its own; no answer of its own. */
function PlainGroup(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const at = state.address.indexOf('#');
  const row = at < 0 ? '' : state.address.slice(at);
  return h(
    'fieldset',
    { className: 'cds--fieldset', 'data-o4-group': question.id, 'data-o4-address': state.address },
    h('legend', { className: 'cds--label' }, label(question, state)),
    ...underHeadings(question.questions, context, row, (child) =>
      h(QuestionRow, {
        key: context.keyOf(child),
        question: child,
        address: `${context.keyOf(child)}${row}`,
        context,
      }),
    ),
  );
}

/** The rows an address names, outermost first. */
const rowsOf = (address: string): number[] => address.split('#').slice(1).map(Number);

/** A repeating group: its rows, each a fieldset with its questions and a way to remove it, and a way to add one. */
function RepeatingGroup(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const { store } = context;
  const group = question.id;
  // A group inside a row has rows of its own in each outer row, which its address names.
  const at = state.address.indexOf('#');
  const above = at < 0 ? '' : state.address.slice(at);
  const outerRows = rowsOf(state.address);
  const rows = React.useSyncExternalStore(
    (listener) => store.subscribeAll(listener),
    () => store.rows(group, outerRows).join(','),
  )
    .split(',')
    .filter((each) => each !== '')
    .map(Number);
  const add = React.useRef<HTMLButtonElement | null>(null);
  const name = question.label.trim().replace(/:$/, '');
  return h(
    'fieldset',
    { className: 'cds--fieldset', 'data-o4-group': group },
    h('legend', { className: 'cds--label' }, label(question, state)),
    rows.map((row, position) =>
      h(
        'fieldset',
        {
          key: row,
          className: 'cds--fieldset',
          'data-o4-row': String(row),
          style: { marginBlockEnd: '1rem' },
        },
        h('legend', { className: 'cds--label' }, WORDS.rowOf(name, position + 1)),
        ...underHeadings(question.questions, context, `${above}#${String(row)}`, (child, at) =>
          h(QuestionRow, {
            key: context.keyOf(child),
            question: child,
            address: `${context.keyOf(child)}${above}#${String(row)}`,
            context,
            ...(at === 0
              ? {
                  removeGroup: group,
                  removeRow: row,
                  removeFrom: state.address,
                  removeName: WORDS.rowOf(name, position + 1),
                }
              : {}),
          }),
        ),
      ),
    ),
    h(
      Button,
      {
        ref: add,
        kind: 'tertiary',
        type: 'button',
        size: 'sm',
        'data-o4-action': 'addRow',
        onClick: () => {
          store.addRow(group, outerRows);
        },
      },
      WORDS.addRow,
    ),
  );
}

function componentFor(
  question: Question,
  state: QuestionState,
): (props: KindProps) => React.ReactElement {
  if (question.save === 'obsGroup')
    return question.kind === 'repeating' ? RepeatingGroup : PlainGroup;
  if (question.kind === 'workspace-launcher') return Launcher;
  if (question.settings.notKeptHere === true) return NotKeptHere;
  if (!state.enterable) return ReadOnlyQuestion;
  if (question.kind === 'time') return TimeQuestion;
  if (question.kind === 'datetime' && question.save === 'obs') return DateTimeQuestion;
  if (isPlacePicker(question)) return PlaceQuestion;
  if (question.kind === 'drug' || question.kind === 'problem') return SearchedQuestion;
  if (question.kind === 'select-concept-answers' && question.answers.length === 0)
    return ServerChoice;
  if (question.save === 'diagnosis') return DiagnosisQuestion;
  if (question.save === 'testOrder') return OrdersQuestion;
  if (numberChoices(question) !== undefined) return OneChoice;
  switch (question.valueType) {
    case 'number':
      return NumberQuestion;
    case 'coded':
      return OneChoice;
    case 'codedList':
      return TickBoxes;
    case 'date':
      return DateQuestion;
    default:
      return LongText;
  }
}

/** An answer's own date: the row `date_<id>` of the state, drawn under its answer. */
function AnswerDate(props: {
  question: Question;
  address: string;
  context: QuestionContext;
}): React.ReactElement | null {
  const { context } = props;
  const at = `date_${props.address}`;
  const state = useQuestion(context.store, at);
  const [touched, setTouched] = React.useState(false);
  if (state === undefined || !state.shown) return null;
  const showing = (touched || context.showAll) && state.refused.length > 0;
  return h(TextInput, {
    id: `${inputId(props.address)}-date`,
    'data-o4-input': '',
    type: 'date',
    labelText: WORDS.dateOf(props.question.label.trim().replace(/:$/, '')),
    value: typeof state.value === 'string' ? state.value : '',
    onBlur: () => {
      setTouched(true);
    },
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      context.store.set(at, event.target.value === '' ? null : event.target.value);
    },
    ...(showing
      ? {
          invalid: true,
          // Named as its description too, as every refusal is (see `common`).
          'aria-describedby': `${inputId(props.address)}-date-error-msg`,
          invalidText: h(
            'span',
            { 'data-o4-refusal': state.refused.map((each) => each.kind).join(' ') },
            state.refused.map((each) => each.message).join(' '),
          ),
        }
      : {}),
  });
}

/**
 * One question at one address: its row on the page, with everything a check finds it by. A
 * hidden question draws nothing at all. `data-o4-drawn` counts how often this row was drawn.
 */
export const QuestionRow = React.memo(function QuestionRow(props: {
  question: Question;
  address: string;
  context: QuestionContext;
  /** Set on the first question of a repeating group's row: it carries that row's Remove. */
  removeGroup?: string;
  removeRow?: number;
  /** With them: the address of the group the row is one of. */
  removeFrom?: string;
  removeName?: string;
}): React.ReactElement | null {
  const { question, address, context } = props;
  const state = useQuestion(context.store, address);
  const [touched, setTouched] = React.useState(false);
  const drawn = React.useRef(0);
  // The encounter's date, followed for the words on a late visit's alert.
  const day = React.useSyncExternalStore(
    (listener) => context.store.subscribeAll(listener),
    () =>
      context.dateQuestion === undefined
        ? ''
        : String(context.store.answers()[context.dateQuestion] ?? ''),
  );
  if (state === undefined || !state.shown) return null;
  drawn.current += 1;
  const filled = context.store.filled().find((each) => each.address === address);
  const late =
    state.alert !== undefined &&
    day !== '' &&
    day.slice(0, 10) < context.today &&
    context.heldRanged?.has(question.concept?.toLowerCase() ?? '') !== true;
  const alertWords = [
    ...(state.alert === undefined ? [] : [state.alert.message]),
    ...(late ? [WORDS.ageToday] : []),
    ...(state.ruleAlert === undefined ? [] : [state.ruleAlert]),
  ].join(' ');
  const providerName =
    question.save === 'encounterProvider' &&
    context.providerWas !== undefined &&
    state.value !== context.providerWas
      ? (context.choices[question.id]?.find((each) => each.uuid === context.providerWas)?.display ??
        context.providerWas)
      : undefined;
  // The encounter's own date in the future: the save refuses it in the banner; its row says so
  // too (design note, section 18b, item 7).
  const stopped = context.planStops[address];
  const written = question.label.trim();
  const refused: { kind: string; message: string }[] = [
    ...state.refused.map((each) =>
      each.kind === 'required' && written !== '' && each.message.endsWith(' is required')
        ? { kind: each.kind, message: WORDS.requiredNamed(written) }
        : each,
    ),
    ...(question.save === 'encounterDatetime' &&
    typeof state.value === 'string' &&
    state.value.slice(0, 10) > context.today
      ? [{ kind: 'futureDate', message: WORDS.dateInFuture }]
      : []),
    ...(stopped === undefined ? [] : [stopped]),
  ];
  const showing = (touched || context.showAll) && refused.length > 0;
  const kinds = refused.map((each) => each.kind).join(' ');
  const refusal: Props = showing
    ? {
        invalid: true,
        invalidText: h(
          'span',
          { 'data-o4-refusal': kinds },
          refused.map((each) => each.message).join(' '),
        ),
      }
    : {};
  const empty =
    state.value === null ||
    state.value === '' ||
    (Array.isArray(state.value) && state.value.length === 0);
  const held = context.record[question.id];
  const heldWords =
    held === undefined
      ? ''
      : (question.answers.find((each) => each.concept === held.value)?.label ??
        context.choices[question.id]?.find((each) => each.uuid === held.value)?.display ??
        held.display);
  // The last value is taken by a button only where the form asks for an earlier value (the last
  // visit's fill, or "most recent value"), and only where an answer can be typed.
  // A list of numbers offers, and shows, an earlier value only where it is one of its choices.
  const choices = numberChoices(question);
  const lastValue =
    choices === undefined || choices.some((each) => each.value === state.lastValue?.value)
      ? state.lastValue
      : undefined;
  const canTake =
    lastValue !== undefined &&
    empty &&
    state.enterable &&
    (question.settings.mostRecentValue === true ||
      question.settings.prefill === true ||
      question.rules.some((rule) => rule.where.key?.endsWith('historicalPrepopulateCondition')) ||
      // A list's own last-visit rule is offered too (S7-Ra); a number's alone is shown only (R13).
      ((question.valueType === 'coded' ||
        question.valueType === 'codedList' ||
        choices !== undefined) &&
        question.rules.some(
          (rule) => rule.site === 'R13' && !rule.where.key?.includes('shownDateOptions'),
        )));
  const help = question.settings.help;
  const lastValueId = `${inputId(address)}-last`;
  const noteId = `${inputId(address)}-note`;
  return h(
    'div',
    {
      className: 'o4-form-question',
      style: { marginBlockEnd: '1rem' },
      'data-o4-question': question.id,
      // Enter in a box that "Use this value" has just filled saves nothing.
      onKeyDown: (event: React.KeyboardEvent) => {
        if (
          event.key === 'Enter' &&
          lastValue !== undefined &&
          event.target instanceof HTMLInputElement
        )
          event.preventDefault();
      },
      'data-o4-address': address,
      'data-o4-kind': question.kind,
      'data-o4-drawn': String(drawn.current),
      ...(isRequired(question, state) ? { 'data-o4-required': '' } : {}),
      ...(state.enterable ? {} : { 'data-o4-read-only': '' }),
      ...(state.calculation === undefined ||
      (state.enterable && state.calculation.outcome !== 'value')
        ? {}
        : {
            'data-o4-calculated': state.calculation.outcome === 'value' ? 'value' : 'notCalculated',
          }),
      ...(showing ? { 'data-o4-refused': kinds } : {}),
      ...(state.alert === undefined ? {} : { 'data-o4-alert': state.alert.kind }),
      ...(filled === undefined ? {} : { 'data-o4-filled': filled.date }),
    },
    help === undefined
      ? null
      : h(
          'div',
          null,
          h(
            'label',
            { className: 'cds--label', htmlFor: inputId(address) },
            label(question, state),
          ),
          h(
            'div',
            { id: helpId(address), 'data-o4-help': '', className: 'cds--form__helper-text' },
            help,
          ),
        ),
    h(componentFor(question, state), {
      question,
      state,
      context,
      refusal,
      touch: () => {
        afterPress(() => {
          setTouched(true);
        });
      },
    }),
    !isDateList(question, state)
      ? null
      : h(
          'div',
          {
            id: dateLineId(address),
            'data-o4-date-line': '',
            style: { marginBlockStart: '0.25rem', fontWeight: 600 },
          },
          context.savedDay === undefined
            ? WORDS.dateToday(dayWords(context.today))
            : WORDS.dateSaved(dayWords(context.savedDay)),
        ),
    question.hasDatePart === true && !empty ? h(AnswerDate, { question, address, context }) : null,
    question.save === 'personAttribute' && held !== undefined && state.value === held.value
      ? h(
          'div',
          {
            'data-o4-from-record': '',
            style: { marginBlockStart: '0.25rem', fontSize: '0.875rem' },
          },
          [WORDS.fromRecord, context.recordAsOf && WORDS.asToday(context.recordAsOf)]
            .filter(Boolean)
            .join('. '),
        )
      : null,
    question.save === 'personAttribute' && held !== undefined && state.value !== held.value
      ? h(
          'div',
          { 'data-o4-detail-note': '', style: { marginBlockStart: '0.25rem', fontWeight: 600 } },
          empty ? WORDS.detailCleared(heldWords) : WORDS.detailWas(heldWords),
        )
      : null,
    filled !== undefined &&
      h(
        'div',
        {
          id: markId(address),
          'data-o4-fill-mark': '',
          style: { marginBlockStart: '0.25rem', fontSize: '0.875rem' },
        },
        WORDS.filledFrom(dayWords(filled.date)),
      ),
    state.eitherWay === true &&
      h(
        'div',
        {
          id: eitherWayId(address),
          'data-o4-either-way': '',
          className: 'cds--form__helper-text',
          style: { marginBlockStart: '0.25rem' },
        },
        WORDS.eitherWay,
      ),
    alertWords !== '' &&
      h(
        'div',
        {
          id: ruleAlertId(address),
          'data-o4-alert-text': '',
          style: {
            fontWeight: 600,
            marginBlockStart: '0.25rem',
            color: state.alert?.kind === 'critical' ? '#a2191f' : '#161616',
          },
        },
        alertWords,
      ),
    providerName !== undefined &&
      h(
        'div',
        { style: { marginBlockStart: '0.25rem', fontSize: '0.875rem' } },
        WORDS.providerWas(providerName),
      ),
    lastValue !== undefined &&
      h(
        'div',
        {
          id: lastValueId,
          'data-o4-last-value': '',
          style: { marginBlockStart: '0.25rem', fontSize: '0.875rem' },
        },
        WORDS.lastValue(
          shownValue(question, lastValue.value, context),
          dayWords(lastValue.date),
          (lastValue as { from?: string }).from,
        ),
      ),
    canTake &&
      h(
        Button,
        {
          kind: 'ghost',
          type: 'button',
          size: 'sm',
          'data-o4-action': 'useLastValue',
          'aria-describedby': lastValueId,
          onClick: () => {
            const value: Value = lastValue.value;
            context.store.set(
              address,
              question.valueType === 'codedList' && typeof value === 'string' ? [value] : value,
            );
            setTouched(true);
            // The button goes: the focus goes to the box it filled, and the value is said once.
            setTimeout(() => {
              document.getElementById(inputId(address))?.focus();
              context.announce(
                `${question.label.trim().replace(/:$/, '')}: ${shownValue(question, lastValue.value, context)}`,
              );
            }, 0);
          },
        },
        WORDS.useLastValue,
      ),
    // A note of this same visit: offered while the box is empty, and taken only by the button.
    state.note !== undefined &&
      empty &&
      state.enterable &&
      h(
        'div',
        {
          id: noteId,
          'data-o4-note': state.note === 'failed' ? 'failed' : 'offered',
          style: { marginBlockStart: '0.25rem', fontSize: '0.875rem', whiteSpace: 'pre-wrap' },
        },
        state.note === 'failed'
          ? WORDS.noteNotLooked
          : WORDS.noteOffered(state.note.from, noteWhenWords(state.note.instant), state.note.text),
      ),
    state.note !== undefined &&
      state.note !== 'failed' &&
      empty &&
      state.enterable &&
      h(
        Button,
        {
          kind: 'ghost',
          type: 'button',
          size: 'sm',
          'data-o4-action': 'useNote',
          'aria-describedby': noteId,
          onClick: () => {
            const text = state.note === undefined || state.note === 'failed' ? '' : state.note.text;
            context.store.set(address, text);
            setTouched(true);
            // The button goes: the focus goes to the box it filled, and the value is said once.
            setTimeout(() => {
              document.getElementById(inputId(address))?.focus();
              context.announce(`${question.label.trim().replace(/:$/, '')}: ${text}`);
            }, 0);
          },
        },
        WORDS.useLastValue,
      ),
    props.removeGroup !== undefined &&
      props.removeRow !== undefined &&
      h(
        Button,
        {
          kind: 'ghost',
          type: 'button',
          size: 'sm',
          'data-o4-action': 'removeRow',
          onClick: () => {
            const group = props.removeGroup as string;
            const from = props.removeFrom as string;
            context.store.removeRow(group, props.removeRow as number, rowsOf(from));
            // That group's own Add: an inner group's is inside its outer row.
            document
              .querySelector<HTMLElement>(
                `[data-o4-address="${from}"] [data-o4-group="${group}"] > [data-o4-action="addRow"]`,
              )
              ?.focus();
          },
        },
        `${WORDS.removeRow} ${props.removeName ?? ''}`.trim(),
      ),
  );
});
