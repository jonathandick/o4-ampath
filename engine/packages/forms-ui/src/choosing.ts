// The questions whose answer is chosen into a list beside the box: diagnoses, searched for, and
// test orders, picked from the form's own (design note, section 20, items 1 to 3 and 10); and sprint
// 7's drug, problem and place, searched for (section 21).
import React from 'react';
import { Button, Select, SelectItem, TextInput } from '@carbon/react';
import { common, h, inputId, label, type KindProps } from './questions.ts';
import type { Named } from './calls.ts';
import { WORDS } from './words.ts';

/** The label above the chosen ones; the control under them keeps its own, read but not seen. */
function heading(props: KindProps): React.ReactElement {
  return h(
    'label',
    { className: 'cds--label', htmlFor: inputId(props.state.address) },
    label(props.question, props.state),
  );
}

/** One chosen row: its name, what else is said of it, and "Remove" where it may be removed. */
function Chosen(props: {
  concept: string;
  name: string;
  extra?: React.ReactNode[];
  remove?: () => void;
}): React.ReactElement {
  return h(
    'li',
    {
      'data-o4-chosen': props.concept,
      style: { display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' },
    },
    h('span', { 'data-o4-chosen-name': '' }, props.name),
    ...(props.extra ?? []),
    props.remove === undefined
      ? null
      : h(
          Button,
          {
            kind: 'ghost',
            size: 'sm',
            type: 'button',
            'data-o4-action': 'removeChosen',
            'aria-label': WORDS.removeNamed(props.name),
            onClick: props.remove,
          },
          WORDS.removeRow,
        ),
  );
}

const list = (value: unknown): string[] =>
  Array.isArray(value) ? (value as string[]) : typeof value === 'string' ? [value] : [];

/** After a removal the focus goes to the box that adds one, always (the owner, 22 Dec 2026). */
function removeAt(props: KindProps, chosen: string[], concept: string, name: string): void {
  const { state, context } = props;
  const left = chosen.filter((each) => each !== concept);
  context.store.set(
    state.address,
    left.length === 0 ? null : props.question.valueType === 'codedList' ? left : (left[0] ?? null),
  );
  context.announce(WORDS.removed(name));
  setTimeout(() => {
    document.getElementById(inputId(state.address))?.focus();
  }, 0);
}

/** How long the typing must have stopped before the one search is made. */
const SEARCH_AFTER_MS = 300;

interface Found {
  found: { uuid: string; display: string }[];
  more: boolean;
  /** A search in two parts (sprint 8): what other languages add, still under way, or failed. */
  also?: { uuid: string; display: string }[] | 'under way' | 'failed';
}

/** What one kind of search looks in, and what it says. */
interface Looked {
  search: ((words: string) => Promise<Answered>) | undefined;
  placeholder: string;
  noneFound: (words: string) => string;
  found: (count: number) => string;
  failed: string;
  /** Sprint 7's searches: the states `[data-o4-list]`, "Try again", and Enter in the box saves nothing. */
  list?: boolean;
}
type Answered =
  | {
      ok: true;
      found: Named[];
      more?: boolean | Promise<boolean>;
      also?: Named[] | 'failed' | Promise<Named[] | 'failed'>;
    }
  | { ok: false };

function answeredInParts(
  got: Awaited<ReturnType<NonNullable<KindProps['context']['searchDiagnosesInParts']>>>,
): Answered {
  return got.ok ? { ok: true, found: got.first, also: got.also, more: got.more ?? false } : got;
}

/**
 * A diagnosis, or a list of them, searched for and chosen. The answer is the concept's id, or the
 * ids in the order chosen; words in the search box are never an answer.
 */
export function DiagnosisQuestion(props: KindProps): React.ReactElement {
  const { searchDiagnoses, searchDiagnosesInParts } = props.context;
  // In the nurse's language first, where the data layer can search in two parts.
  const search = React.useMemo(
    () =>
      searchDiagnosesInParts === undefined
        ? searchDiagnoses
        : async (words: string): Promise<Answered> =>
            answeredInParts(await searchDiagnosesInParts(words)),
    [searchDiagnoses, searchDiagnosesInParts],
  );
  return h(SearchQuestion, {
    ...props,
    looked: {
      search,
      placeholder: WORDS.diagnosisSearch,
      noneFound: WORDS.diagnosisNoneFound,
      found: WORDS.diagnosisFound,
      failed: WORDS.diagnosisSearchFailed,
    },
  });
}

const DRUG_CLASSES = ['Drug'];
const PROBLEM_CLASSES = ['Diagnosis', 'Finding', 'Symptom', 'Symptom/Finding'];

/** A drug, a problem, or a place, searched for and chosen (S7-Ka, Kb, Fa). */
export function SearchedQuestion(props: KindProps): React.ReactElement {
  const { question, context } = props;
  const { searchConcepts, searchConceptsInParts, searchLocations } = context;
  const kind =
    question.kind === 'drug' ? 'drug' : question.kind === 'problem' ? 'problem' : 'facility';
  const search = React.useMemo(() => {
    if (kind === 'facility')
      return searchLocations === undefined
        ? undefined
        : async (words: string): Promise<Answered> => {
            const got = await searchLocations(words);
            return got.ok ? { ok: true, found: got.results, more: got.more } : got;
          };
    const classes = kind === 'drug' ? DRUG_CLASSES : PROBLEM_CLASSES;
    // In the nurse's language first, where the data layer can search in two parts.
    if (searchConceptsInParts !== undefined)
      return async (words: string): Promise<Answered> =>
        answeredInParts(await searchConceptsInParts(words, classes));
    return searchConcepts === undefined
      ? undefined
      : async (words: string): Promise<Answered> => {
          const got = await searchConcepts(words, classes);
          return got.ok ? { ok: true, found: got.results, more: got.more } : got;
        };
  }, [kind, searchConcepts, searchConceptsInParts, searchLocations]);
  return h(SearchQuestion, {
    ...props,
    looked: {
      search,
      placeholder: WORDS.searchFor(kind),
      noneFound: (words: string) => WORDS.noneFound(kind, words),
      found: (count: number) => WORDS.foundCount(kind, count),
      failed: WORDS.searchFailed,
      list: true,
    },
  });
}

function SearchQuestion(props: KindProps & { looked: Looked }): React.ReactElement {
  const { question, state, context, looked } = props;
  const [again, setAgain] = React.useState(0);
  const [words, setWords] = React.useState('');
  const [found, setFound] = React.useState<Found | 'failed' | 'searching' | null>(null);
  const [already, setAlready] = React.useState<string | null>(null);
  const box = React.useRef<HTMLInputElement | null>(null);
  const rows = React.useRef<HTMLUListElement | null>(null);
  const asked = React.useRef(0);
  const chosen = list(state.value);
  const typed = words.trim();
  React.useEffect(() => {
    // An answer to an earlier search is dropped, whatever the box now holds.
    const mine = (asked.current += 1);
    if (typed.length < 2) {
      setFound(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      setFound('searching');
      const search = looked.search;
      void (search ? search(typed) : Promise.resolve({ ok: false as const })).then(
        async (answer: Answered) => {
          if (mine !== asked.current) return;
          if (!answer.ok) {
            setFound('failed');
            return;
          }
          if (answer.also === undefined) {
            setFound({ found: answer.found, more: (await answer.more) === true });
            return;
          }
          // The first part is listed as soon as it is in; the second is added under it.
          setFound({ found: answer.found, more: false, also: 'under way' });
          const also = await answer.also;
          const more = (await answer.more) === true;
          if (mine === asked.current) setFound({ found: answer.found, more, also });
        },
      );
    }, SEARCH_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [typed, looked.search, again]);
  const listId = `${inputId(state.address)}-results`;
  const listed = typeof found === 'object' && found !== null ? found : null;
  const first = listed?.found ?? [];
  const second = Array.isArray(listed?.also) ? listed.also : [];
  const results = [...first, ...second];
  const under = listed?.also === 'under way';
  const halfFailed = listed?.also === 'failed';
  const named = (concept: string): string => context.names.get(concept) ?? concept;
  const [status, words_] =
    already !== null
      ? ['already', WORDS.alreadyListed(named(already))]
      : found === null
        ? ['idle', '']
        : found === 'searching'
          ? ['searching', WORDS.diagnosisSearching]
          : found === 'failed'
            ? ['failed', looked.failed]
            : under
              ? ['searching', WORDS.diagnosisSearching]
              : results.length === 0
                ? // Nothing in her language, and the others not searched: not "none found".
                  halfFailed
                  ? ['found', '']
                  : ['none', looked.noneFound(typed)]
                : ['found', looked.found(results.length)];
  const tryAgain = h(
    Button,
    {
      kind: 'tertiary',
      size: 'sm',
      type: 'button',
      'data-o4-action': 'tryAgain',
      onClick: () => {
        setAgain((before) => before + 1);
        box.current?.focus();
      },
    },
    WORDS.tryAgain,
  );
  // With two parts the line stands under the list: it comes with the second part, and nothing
  // already listed may move.
  const moreLine =
    listed?.more && already === null
      ? h('p', { 'data-o4-search-more': '', className: 'cds--form__helper-text' }, WORDS.searchMore)
      : null;
  const result = (each: { uuid: string; display: string }): React.ReactElement =>
    h(
      'li',
      { key: each.uuid },
      h(
        Button,
        {
          kind: 'ghost',
          size: 'sm',
          type: 'button',
          'data-o4-result': each.uuid,
          onClick: () => {
            context.names.set(each.uuid, each.display);
            const many = question.valueType === 'codedList';
            if (many && chosen.includes(each.uuid)) setAlready(each.uuid);
            else {
              setAlready(null);
              context.store.set(state.address, many ? [...chosen, each.uuid] : each.uuid);
            }
            setWords('');
            setFound(null);
            box.current?.focus();
          },
        },
        each.display,
      ),
    );
  // While the list is open nothing above it is drawn or taken away by leaving the box: a press on
  // a result must end on that result (design note, section 20b, item I). Save shows it anyway.
  const refusal = results.length > 0 && !context.showAll ? {} : props.refusal;
  return h(
    'div',
    { 'data-o4-diagnosis': '' },
    heading(props),
    chosen.length === 0
      ? null
      : h(
          'ul',
          { ref: rows, style: { listStyle: 'none', padding: 0 } },
          ...chosen.map((concept) =>
            h(Chosen, {
              key: concept,
              concept,
              name: named(concept),
              remove: () => {
                setAlready(null);
                removeAt(props, chosen, concept, named(concept));
              },
            }),
          ),
        ),
    h(TextInput, {
      ...common({ ...props, refusal }),
      labelText: '',
      hideLabel: true,
      ref: box,
      type: 'text',
      autoComplete: 'off',
      placeholder: looked.placeholder,
      ...(looked.list
        ? {
            // Enter in this box chooses nothing and saves nothing: a choice is its own button.
            onKeyDown: (event: React.KeyboardEvent) => {
              if (event.key === 'Enter') event.preventDefault();
            },
          }
        : {}),
      'aria-controls': listId,
      value: words,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        setAlready(null);
        setWords(event.target.value);
      },
    }),
    h(
      'div',
      looked.list && (status === 'none' || status === 'failed')
        ? { 'data-o4-list': status === 'none' ? 'empty' : 'failed' }
        : {},
      h(
        'p',
        { role: 'status', 'data-o4-search-status': status, className: 'cds--form__helper-text' },
        words_,
      ),
      status === 'failed' ? tryAgain : null,
    ),
    listed?.also === undefined ? moreLine : null,
    h(
      'ul',
      { id: listId, 'data-o4-results': '', style: { listStyle: 'none', padding: 0 } },
      ...first.map(result),
      second.length === 0
        ? null
        : h('li', { key: 'other-languages', className: 'cds--label' }, WORDS.otherLanguages),
      ...second.map(result),
    ),
    halfFailed
      ? h(
          'div',
          null,
          h(
            'p',
            { role: 'status', className: 'cds--form__helper-text' },
            WORDS.otherLanguagesFailed,
          ),
          tryAgain,
        )
      : null,
    listed?.also === undefined ? null : moreLine,
  );
}

/** Tests chosen from the form's own list, each a row; an order the laboratory has begun stays. */
export function OrdersQuestion(props: KindProps): React.ReactElement {
  const { question, state, context } = props;
  const rows = React.useRef<HTMLUListElement | null>(null);
  const chosen = list(state.value);
  const named = (concept: string): string =>
    question.answers.find((each) => each.concept === concept)?.label.trim() ??
    context.names.get(concept) ??
    concept;
  const offered = question.answers.filter(
    (each) => !chosen.includes(each.concept) && !(state.notOffered ?? []).includes(each.concept),
  );
  const stop = context.orderStops[question.id];
  return h(
    'div',
    { 'data-o4-orders': '' },
    heading(props),
    chosen.length === 0
      ? null
      : h(
          'ul',
          { ref: rows, style: { listStyle: 'none', padding: 0 } },
          ...chosen.map((concept) => {
            const held = context.heldOrders.get(concept);
            return h(Chosen, {
              key: concept,
              concept,
              name: named(concept),
              extra: held
                ? [
                    h('span', { key: 'n', 'data-o4-order-number': '' }, held.orderNumber),
                    held.begun ? h('span', { key: 'b', 'data-o4-begun': '' }, WORDS.begun) : null,
                  ]
                : [],
              ...(held?.begun
                ? {}
                : {
                    remove: () => {
                      removeAt(props, chosen, concept, named(concept));
                    },
                  }),
            });
          }),
        ),
    h(AddList, {
      props,
      offered,
      add: (concept: string) => {
        context.store.set(state.address, [...chosen, concept]);
      },
    }),
    stop === undefined
      ? null
      : h('p', { 'data-o4-order-stop': '', style: { fontWeight: 600 } }, stop),
    context.newForm
      ? h('p', { 'data-o4-order-note': '', className: 'cds--form__helper-text' }, WORDS.orderNote)
      : null,
  );
}

/**
 * "Add a test": keys on the list, closed or open, only move the choice it shows; the test is added
 * by Enter, or by a choice made without the keyboard (a click). Escape and leaving add nothing.
 */
function AddList(args: {
  props: KindProps;
  offered: { concept: string; label: string }[];
  add: (concept: string) => void;
}): React.ReactElement {
  const [shown, setShown] = React.useState('');
  const waiting = React.useRef('');
  const keyed = React.useRef(false);
  const show = (concept: string): void => {
    waiting.current = concept;
    setShown(concept);
  };
  const take = (): void => {
    const concept = waiting.current;
    show('');
    if (concept !== '') args.add(concept);
  };
  return h(
    Select,
    {
      ...common(args.props),
      labelText: '',
      hideLabel: true,
      value: shown,
      // Carbon's Select writes its own `onKeyDown` over one handed to it: heard on the way down.
      onKeyDownCapture: (event: React.KeyboardEvent) => {
        keyed.current = true;
        if (event.key === 'Escape') show('');
        if (event.key === 'Enter') {
          event.preventDefault();
          take();
        }
      },
      // The keys that close an open list reach the page only as they are let go.
      onKeyUp: (event: React.KeyboardEvent) => {
        if (event.key === 'Enter') take();
        if (event.key === 'Escape') show('');
      },
      onPointerDown: () => {
        keyed.current = false;
        show('');
      },
      onBlur: () => {
        keyed.current = false;
        show('');
        args.props.touch();
      },
      onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
        show(event.target.value);
        if (!keyed.current) take();
      },
    },
    h(SelectItem, { value: '', text: WORDS.addTest }),
    ...args.offered.map((each) =>
      h(SelectItem, { key: each.concept, value: each.concept, text: each.label.trim() }),
    ),
  );
}
