// The story editor: write missions and events without touching JSON. Stories are saved by
// the game's backend as files in data/stories; the format and all the checking and
// running of stories come from @freestartrader/shared, so what works here works in the
// game.

import {
  checkGoals, checkStory, type Choice, choiceBlocked, choose, type Condition, describeGoal,
  type Effect, findStep, type GameData, type GameState, type Goal, isStoryShape, nameOf, nextSteps,
  type Problem, raceById, startStory, type Step, type Story, storyEvent, systemOfZone,
  type Trigger,
} from '@freestartrader/shared';
import './editor.css';

interface Working {
  story: Story;
  /** The story as it is on disk, as JSON; null if it was never saved. */
  saved: string | null;
}

let data: GameData;
const works: Working[] = [];
let current: Working | null = null;
let busy = false;

const app = document.querySelector<HTMLElement>('#app')!;
const listBox = el('nav', { className: 'list' });
const formBox = el('section', { className: 'form' });
const sideBox = el('aside', { className: 'side' });
const status = el('p', { className: 'status' });
status.setAttribute('role', 'status');

// ---- Small helpers ----

type Child = Node | string | null | false;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c): c is Node | string => c !== null && c !== false));
  return node;
}

const button = (text: string, onclick: () => void, props: Partial<HTMLButtonElement> = {}) =>
  el('button', { type: 'button', textContent: text, onclick, ...props });

function field(label: string, control: HTMLElement, hint = ''): HTMLElement {
  return el('label', { className: 'field' }, el('span', {}, label), control,
    hint ? el('small', {}, hint) : null);
}

/** Text edits only redraw the parts around the form, so the cursor stays put. */
function textInput(value: string, set: (v: string) => void, placeholder = ''): HTMLInputElement {
  return el('input', {
    value, placeholder, oninput: (e) => { set((e.target as HTMLInputElement).value); edited(); },
  });
}

function textArea(value: string, set: (v: string) => void, rows: number): HTMLTextAreaElement {
  return el('textarea', {
    value, rows, oninput: (e) => { set((e.target as HTMLTextAreaElement).value); edited(); },
  });
}

function numberInput(value: number, set: (v: number) => void, label: string): HTMLInputElement {
  return el('input', {
    type: 'number', value: String(value), className: 'number', ariaLabel: label,
    oninput: (e) => { set(Number((e.target as HTMLInputElement).value)); edited(); },
  });
}

function checkbox(label: string, checked: boolean, set: (v: boolean) => void): HTMLElement {
  return el('label', { className: 'check' }, el('input', {
    type: 'checkbox', checked,
    onchange: (e) => { set((e.target as HTMLInputElement).checked); edited(); },
  }), label);
}

type Option = [value: string, label: string];

/** Choosing from a list can change what the form shows, so it redraws everything. */
function select(
  options: Option[], value: string, set: (v: string) => void, label = '',
): HTMLSelectElement {
  const all = options.some(([v]) => v === value)
    ? options : [[value, value ? `Missing: ${value}` : 'Choose…'] as Option, ...options];
  const box = el('select', {
    onchange: (e) => { set((e.target as HTMLSelectElement).value); redraw(); },
  }, ...all.map(([v, text]) => el('option', { value: v, textContent: text })));
  box.value = value;
  if (label) box.ariaLabel = label;
  return box;
}

const named = (list: { id: string; name: string }[]): Option[] => list.map((x) => [x.id, x.name]);

const isDirty = (w: Working) => JSON.stringify(w.story) !== w.saved;
const problemsIn = (s: Story) => checkStory(s, data, works.map((w) => w.story.id));

function uniqueId(wanted: string, taken: string[]): string {
  const base = wanted.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 50).replace(/-+$/, '') || 'story';
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}

// ---- Making new things ----

const newChoice = (text = ''): Choice => ({ text, requires: [], effects: [], next: '' });

function newStep(type: Step['type'], id: string): Step {
  switch (type) {
    case 'message': return { id, type, speaker: '', text: '', choices: [newChoice()] };
    case 'goal':
      return {
        id, type, summary: '', goal: { type: 'dock', station: '' }, jumpLimit: 0, effects: [],
        next: '', failNext: '',
      };
    case 'end': return { id, type, outcome: 'success', text: '' };
  }
}

/** Adds a step after another, and returns its id. */
function addStep(story: Story, type: Step['type'], after?: string): string {
  const id = uniqueId(type, story.steps.map((s) => s.id));
  const at = after ? story.steps.findIndex((s) => s.id === after) + 1 : story.steps.length;
  story.steps.splice(at, 0, newStep(type, id));
  return id;
}

function createStory(kind: Story['kind']): void {
  const title = kind === 'mission' ? 'New mission' : 'New event';
  const author = works.at(-1)?.story.author ?? '';
  const trigger: Trigger = kind === 'mission'
    ? { on: 'board', station: data.startStation } : { on: 'dock', station: '' };
  open({
    story: {
      id: uniqueId(title, works.map((w) => w.story.id)), kind, title, summary: '',
      author: author === 'Example' ? '' : author,
      draft: true, trigger, chance: kind === 'mission' ? 100 : 25, requires: [], repeat: false,
      first: 'message', steps: [newStep('message', 'message')],
    },
    saved: null,
  }, true);
}

function duplicate(w: Working): void {
  const story = structuredClone(w.story);
  story.title = `${story.title} copy`;
  story.draft = true;
  story.id = uniqueId(story.title, works.map((x) => x.story.id));
  open({ story, saved: null }, true);
}

function open(w: Working, add = false): void {
  if (add) works.push(w);
  current = w;
  test = null;
  status.textContent = '';
  redraw();
  scrollTo(0, 0);
}

// ---- Talking to the backend ----

async function api(method: string, path: string, body?: unknown): Promise<any> {
  const res = await fetch(`/api/stories${path}`, {
    method,
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? null : JSON.stringify(body),
  });
  const answer = await res.json().catch(() => ({ error: `The game backend answered ${res.status}` }));
  if (!res.ok) throw new Error(answer.error);
  return answer;
}

function say(text: string, error = false): void {
  status.textContent = text;
  status.className = `status${error ? ' error' : ''}`;
}

/** Runs one backend action at a time and reports how it went. */
async function act(done: string, action: () => Promise<unknown>): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    await action();
    say(done);
  }
  catch (e) {
    const m = (e as Error).message;
    say(/fetch/i.test(m) ? 'No answer from the game backend. Is it still running?' : m, true);
  }
  busy = false;
  redraw();
}

async function save(w: Working): Promise<void> {
  const json = JSON.stringify(w.story);
  await api('PUT', `/${w.story.id}`, w.story);
  w.saved = json;
}

function savedMessage(w: Working): string {
  const n = problemsIn(w.story).length;
  if (n) return `Saved. It stays out of the game until ${n === 1 ? 'its problem is' : `its ${n} problems are`} fixed.`;
  return w.story.draft ? 'Saved as a draft.' : 'Saved. It is in the game now.';
}

const saveCurrent = () => {
  const w = current;
  if (w) void act(savedMessage(w), () => save(w));
};

function remove(w: Working): void {
  if (!confirm(`Delete "${w.story.title}"? This removes its file.`)) return;
  void act('Deleted.', async () => {
    if (w.saved !== null) await api('DELETE', `/${w.story.id}`);
    works.splice(works.indexOf(w), 1);
    current = works[0] ?? null;
    test = null;
  });
}

// ---- Conditions and effects ----

const storyOptions = (): Option[] => works.map((w) => [w.story.id, w.story.title || w.story.id]);
const commodities = () => named(data.commodities);
const firstOf = (list: { id: string }[]) => list[0]?.id ?? '';

const conditionKinds: Record<Condition['type'], [string, () => Condition]> = {
  credits: ['Has credits', () => ({ type: 'credits', atLeast: 100 })],
  cargo: ['Has cargo', () => ({ type: 'cargo', commodity: firstOf(data.commodities), tonnes: 1 })],
  race: ['Race', () => ({ type: 'race', race: firstOf(data.races), is: true })],
  reputation: ['Standing', () => ({ type: 'reputation', faction: firstOf(data.factions), atLeast: 10 })],
  flag: ['Flag', () => ({ type: 'flag', flag: '', is: true })],
  story: ['Earlier story', () => ({ type: 'story', story: '', outcome: 'success' })],
};

const effectKinds: Record<Effect['type'], [string, () => Effect]> = {
  credits: ['Credits', () => ({ type: 'credits', amount: 100 })],
  cargo: ['Cargo', () => ({ type: 'cargo', commodity: firstOf(data.commodities), tonnes: 1 })],
  reputation: ['Standing', () => ({ type: 'reputation', faction: firstOf(data.factions), amount: 5 })],
  flag: ['Flag', () => ({ type: 'flag', flag: '', set: true })],
};

function flagInput(value: string, set: (v: string) => void): HTMLInputElement {
  const input = textInput(value, set, 'e.g. helped highland');
  input.setAttribute('list', 'flags');
  input.ariaLabel = 'Flag name';
  return input;
}

const yesNo = (value: boolean, yes: string, no: string, set: (v: boolean) => void) =>
  select([['y', yes], ['n', no]], value ? 'y' : 'n', (v) => set(v === 'y'));

function conditionFields(c: Condition): Child[] {
  switch (c.type) {
    case 'credits': return ['at least', numberInput(c.atLeast, (v) => { c.atLeast = v; }, 'Credits')];
    case 'cargo':
      return ['at least', numberInput(c.tonnes, (v) => { c.tonnes = v; }, 'Tonnes'), 't of',
        select(commodities(), c.commodity, (v) => { c.commodity = v; }, 'Commodity')];
    case 'race':
      return [yesNo(c.is, 'is', 'is not', (v) => { c.is = v; }),
        select(named(data.races), c.race, (v) => { c.race = v; }, 'Race')];
    case 'reputation':
      return ['with', select(named(data.factions), c.faction, (v) => { c.faction = v; }, 'Faction'),
        'at least', numberInput(c.atLeast, (v) => { c.atLeast = v; }, 'Standing')];
    case 'flag':
      return [flagInput(c.flag, (v) => { c.flag = v; }),
        yesNo(c.is, 'is set', 'is not set', (v) => { c.is = v; })];
    case 'story':
      return [select(storyOptions(), c.story, (v) => { c.story = v; }, 'Story'),
        select([['success', 'succeeded'], ['failed', 'failed']], c.outcome,
          (v) => { c.outcome = v as typeof c.outcome; }, 'Outcome')];
  }
}

function effectFields(e: Effect): Child[] {
  switch (e.type) {
    case 'credits': return ['change by', numberInput(e.amount, (v) => { e.amount = v; }, 'Credits')];
    case 'cargo':
      return ['change by', numberInput(e.tonnes, (v) => { e.tonnes = v; }, 'Tonnes'), 't of',
        select(commodities(), e.commodity, (v) => { e.commodity = v; }, 'Commodity')];
    case 'reputation':
      return ['with', select(named(data.factions), e.faction, (v) => { e.faction = v; }, 'Faction'),
        'change by', numberInput(e.amount, (v) => { e.amount = v; }, 'Standing')];
    case 'flag':
      return [yesNo(e.set, 'set', 'clear', (v) => { e.set = v; }),
        flagInput(e.flag, (v) => { e.flag = v; })];
  }
}

/** A list of conditions or effects, with a way to add and remove them. */
function ruleList<T extends { type: string }>(
  title: string, list: T[], kinds: Record<string, [string, () => T]>,
  fields: (item: T) => Child[], hint: string,
): HTMLElement {
  const options = Object.entries(kinds).map(([k, [label]]): Option => [k, label]);
  return el('div', { className: 'rules' },
    el('div', { className: 'rules-head' }, el('span', {}, title),
      button('+ Add', () => { list.push(Object.values(kinds)[0]![1]()); redraw(); },
        { className: 'small', ariaLabel: `Add to: ${title}` })),
    list.length && hint ? el('small', {}, hint) : null,
    ...list.map((item, i) => el('div', { className: 'rule' },
      select(options, item.type, (v) => { list[i] = kinds[v]![1](); }, `${title}: kind`),
      ...fields(item),
      button('×', () => { list.splice(i, 1); redraw(); },
        { className: 'small', ariaLabel: 'Remove' }))));
}

const conditionList = (title: string, list: Condition[]) =>
  ruleList(title, list, conditionKinds, conditionFields, '');
const effectList = (title: string, list: Effect[]) =>
  ruleList(title, list, effectKinds, effectFields, 'Use a minus number to take away.');

// ---- The form ----

const TypeNames: Record<Step['type'], string> = { message: 'Message', goal: 'Goal', end: 'Ending' };

function stepLabel(story: Story, s: Step): string {
  const text = s.type === 'goal' ? s.summary || describeGoal(data, s.goal) : s.text;
  const snippet = text.replace(/\s+/g, ' ').slice(0, 40);
  return `${story.steps.indexOf(s) + 1}. ${TypeNames[s.type]}${snippet ? `: ${snippet}` : ''}`;
}

/** Where to go next: an existing step, or a new one made on the spot. */
function nextSelect(
  story: Story, from: Step, value: string, set: (v: string) => void, none = '',
): HTMLSelectElement {
  return select([
    ...(none ? [['', none] as Option] : []),
    ...story.steps.map((s): Option => [s.id, stepLabel(story, s)]),
    ['+message', '+ New message'], ['+goal', '+ New goal'], ['+end', '+ New ending'],
  ], value, (v) => {
    set(v.startsWith('+') ? addStep(story, v.slice(1) as Step['type'], from.id) : v);
  }, 'Next step');
}

function choiceCard(story: Story, step: Step & { type: 'message' }, c: Choice, i: number): HTMLElement {
  return el('div', { className: 'choice' },
    el('div', { className: 'choice-top' },
      field(`Choice ${i + 1}`, textInput(c.text, (v) => { c.text = v; }, 'What the player says')),
      field('Leads to', nextSelect(story, step, c.next, (v) => { c.next = v; })),
      button('×', () => { step.choices.splice(i, 1); redraw(); },
        { className: 'small', ariaLabel: `Remove choice ${i + 1}` })),
    conditionList('Only if', c.requires),
    effectList('What changes', c.effects));
}

const goalKinds: Record<Goal['type'], [string, () => Goal]> = {
  dock: ['Dock at a station', () => ({ type: 'dock', station: '' })],
  deliver: ['Deliver cargo', () => ({
    type: 'deliver', station: '', commodity: firstOf(data.commodities), tonnes: 5,
  })],
  reach: ['Reach a zone', () => ({ type: 'reach', zone: '' })],
};

function goalFields(g: Goal): Child[] {
  if (g.type === 'reach') {
    return [field('Zone', select(named(data.zones), g.zone, (v) => { g.zone = v; }))];
  }
  const station = field('Station', select(named(data.stations), g.station, (v) => { g.station = v; }));
  if (g.type === 'dock') return [station];
  return [
    field('Tonnes', numberInput(g.tonnes, (v) => { g.tonnes = v; }, 'Tonnes')),
    field('Commodity', select(commodities(), g.commodity, (v) => { g.commodity = v; })),
    station,
  ];
}

function stepFields(story: Story, s: Step): Child[] {
  switch (s.type) {
    case 'message':
      return [
        field('Who is speaking', textInput(s.speaker, (v) => { s.speaker = v; }, 'e.g. Dockmaster Ives')),
        field('What they say', textArea(s.text, (v) => { s.text = v; }, 4)),
        ...s.choices.map((c, i) => choiceCard(story, s, c, i)),
        button('+ Add a choice', () => { s.choices.push(newChoice()); redraw(); }),
      ];
    case 'goal':
      return [
        el('div', { className: 'columns' },
          field('The player must', select(
            Object.entries(goalKinds).map(([k, [label]]): Option => [k, label]), s.goal.type,
            (v) => { s.goal = goalKinds[v as Goal['type']][1](); },
          )),
          ...goalFields(s.goal)),
        field('Shown in the mission list', textInput(s.summary, (v) => { s.summary = v; },
          describeGoal(data, s.goal)), 'Leave empty to describe the goal automatically.'),
        field('Then', nextSelect(story, s, s.next, (v) => { s.next = v; })),
        effectList('What changes when it is done', s.effects),
        el('div', { className: 'columns' },
          field('Jumps allowed', numberInput(s.jumpLimit, (v) => { s.jumpLimit = v; }, 'Jumps allowed'),
            '0 means no limit.'),
          field('If they run out', nextSelect(story, s, s.failNext, (v) => { s.failNext = v; },
            'The story fails'))),
      ];
    case 'end':
      return [
        field('How it ends', select([
          ['success', 'Success'], ['failed', 'Failure'],
          ['declined', 'Turned down: can be offered again'],
        ], s.outcome, (v) => { s.outcome = v as typeof s.outcome; })),
        field('Last words', textInput(s.text, (v) => { s.text = v; }), 'Shown as a short notice. Can be empty.'),
      ];
  }
}

function removeStep(story: Story, s: Step): void {
  story.steps.splice(story.steps.indexOf(s), 1);
  // Unhook whatever led here, so the gap shows up as something to choose again.
  for (const other of story.steps) {
    if (other.type === 'message') {
      for (const c of other.choices) if (c.next === s.id) c.next = '';
    }
    if (other.type === 'goal') {
      if (other.next === s.id) other.next = '';
      if (other.failNext === s.id) other.failNext = '';
    }
  }
  if (story.first === s.id) story.first = story.steps[0]?.id ?? '';
  redraw();
}

function stepCard(story: Story, s: Step): HTMLElement {
  const i = story.steps.indexOf(s);
  const move = (by: number) => () => {
    story.steps.splice(i, 1);
    story.steps.splice(i + by, 0, s);
    redraw();
  };
  return el('article', { className: `step ${s.type}`, id: `step-${s.id}` },
    el('header', {},
      el('h3', {}, `${i + 1}. ${TypeNames[s.type]}`),
      story.first === s.id
        ? el('span', { className: 'badge' }, 'Starts here')
        : s.type !== 'end' && button('Start here', () => { story.first = s.id; redraw(); }, { className: 'small' }),
      el('span', { className: 'grow' }),
      button('↑', move(-1), { className: 'small', disabled: i === 0, ariaLabel: 'Move up' }),
      button('↓', move(1), {
        className: 'small', disabled: i === story.steps.length - 1, ariaLabel: 'Move down',
      }),
      button('Delete', () => removeStep(story, s), { className: 'small' })),
    ...stepFields(story, s));
}

function triggerFields(s: Story): Child[] {
  const t = s.trigger;
  const any = (what: string, list: Option[]): Option[] => [['', `Any ${what}`], ...list];
  return [
    field('When', select([
      ['board', 'On a mission board'], ['dock', 'When the player docks'],
      ['jump', 'When the player arrives by jump'], ['newGame', 'When a new game starts'],
    ], t.on, (v) => {
      s.trigger = v === 'board' ? { on: 'board', station: data.startStation }
        : v === 'dock' ? { on: 'dock', station: '' }
          : v === 'jump' ? { on: 'jump', zone: '' } : { on: 'newGame' };
    })),
    t.on === 'board'
      && field('Station', select(named(data.stations), t.station, (v) => { t.station = v; })),
    t.on === 'dock' && field('Station',
      select(any('station', named(data.stations)), t.station, (v) => { t.station = v; })),
    t.on === 'jump'
      && field('Zone', select(any('zone', named(data.zones)), t.zone, (v) => { t.zone = v; })),
    t.on !== 'board'
      && field('Chance, %', numberInput(s.chance, (v) => { s.chance = v; }, 'Chance in percent')),
  ];
}

function drawForm(): void {
  const w = current;
  if (!w) {
    formBox.replaceChildren(el('p', { className: 'empty' },
      'No stories yet. Start with "New mission" or "New event".'));
    return;
  }
  const s = w.story;
  const flags = new Set(works.flatMap((x) => flagsIn(x.story)));
  formBox.replaceChildren(
    el('datalist', { id: 'flags' }, ...[...flags].map((value) => el('option', { value }))),
    el('article', { className: 'step' },
      el('div', { className: 'columns' },
        field('Title', textInput(s.title, (v) => {
          s.title = v;
          // The id follows the title until the first save fixes it.
          if (w.saved === null) {
            s.id = uniqueId(v, works.filter((x) => x !== w).map((x) => x.story.id));
          }
        })),
        field('Kind', select([['mission', 'Mission'], ['event', 'Event']], s.kind,
          (v) => { s.kind = v as Story['kind']; })),
        field('Author', textInput(s.author, (v) => { s.author = v; }))),
      field('Summary', textArea(s.summary, (v) => { s.summary = v; }, 2),
        s.trigger.on === 'board' ? 'Players read this on the mission board.'
          : 'A note for writers; players don\'t see it.'),
      el('div', { className: 'columns' }, ...triggerFields(s)),
      conditionList('Only if', s.requires),
      checkbox('Can happen more than once', s.repeat, (v) => { s.repeat = v; }),
      checkbox('Draft: keep it out of the game for now', s.draft, (v) => { s.draft = v; })),
    ...s.steps.map((step) => stepCard(s, step)),
    el('div', { className: 'actions' },
      ...(['message', 'goal', 'end'] as const).map((type) =>
        button(`+ ${TypeNames[type]}`, () => {
          const id = addStep(s, type);
          redraw();
          showStep(id);
        }))));
}

function flagsIn(s: Story): string[] {
  const rules: (Condition | Effect)[] = [...s.requires];
  for (const step of s.steps) {
    if (step.type === 'goal') rules.push(...step.effects);
    if (step.type === 'message') for (const c of step.choices) rules.push(...c.requires, ...c.effects);
  }
  return rules.flatMap((r) => (r.type === 'flag' && r.flag.trim() ? [r.flag] : []));
}

function showStep(id: string): void {
  const card = document.getElementById(`step-${id}`);
  card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  card?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
}

// ---- The story map ----

function svg(tag: string, attrs: Record<string, string | number>, ...children: Node[]): SVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.append(...children);
  return node;
}

function storyMap(s: Story, problems: Problem[]): SVGElement {
  // Rows by distance from the start; steps nothing leads to go underneath.
  const row = new Map<string, number>();
  let wave = findStep(s, s.first) ? [s.first] : [];
  for (let depth = 0; wave.length; depth++) {
    for (const id of wave) row.set(id, depth);
    wave = [...new Set(wave.flatMap((id) => nextSteps(findStep(s, id)!)))]
      .filter((id) => !row.has(id) && findStep(s, id));
  }
  const lost = Math.max(-1, ...row.values()) + 1;
  for (const step of s.steps) if (!row.has(step.id)) row.set(step.id, lost);

  const rows: string[][] = [];
  for (const step of s.steps) (rows[row.get(step.id)!] ??= []).push(step.id);
  const W = 92;
  const H = 30;
  const width = Math.max(320, Math.max(0, ...rows.map((r) => r.length)) * (W + 12) + 12);
  const at = new Map<string, { x: number; y: number }>();
  rows.forEach((ids, y) => ids.forEach((id, i) =>
    at.set(id, { x: (width * (i + 0.5)) / ids.length, y: 24 + y * 64 })));

  const map = svg('svg', {
    viewBox: `0 0 ${width} ${Math.max(1, rows.length) * 64 - 16}`, class: 'map', role: 'img',
    'aria-label': 'How the steps lead to each other',
  }, svg('defs', {}, svg('marker', {
    id: 'arrow', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto',
  }, svg('path', { d: 'M0 0 8 4 0 8Z' }))));
  for (const step of s.steps) {
    const a = at.get(step.id)!;
    for (const next of new Set(nextSteps(step))) {
      const b = at.get(next);
      if (!b) continue;
      const down = b.y > a.y;
      const d = down
        ? `M${a.x} ${a.y + H / 2}C${a.x} ${a.y + 40} ${b.x} ${b.y - 40} ${b.x} ${b.y - H / 2}`
        // Back up or sideways: swing out round the side.
        : `M${a.x + W / 2} ${a.y}C${a.x + W / 2 + 40} ${a.y + 30} ${b.x + W / 2 + 40} ${b.y - 30} ${b.x + W / 2} ${b.y}`;
      map.append(svg('path', { d, class: 'edge', 'marker-end': 'url(#arrow)' }));
    }
  }
  for (const step of s.steps) {
    const { x, y } = at.get(step.id)!;
    const bad = problems.some((p) => p.step === step.id);
    const label = svg('text', { x, y: y + 4, 'text-anchor': 'middle' });
    label.textContent = `${s.steps.indexOf(step) + 1}. ${TypeNames[step.type]}`;
    const title = svg('title', {});
    title.textContent = stepLabel(s, step);
    const node = svg('g', { class: `node ${step.type}${bad ? ' bad' : ''}` }, title,
      svg('rect', { x: x - W / 2, y: y - H / 2, width: W, height: H, rx: 6 }), label);
    node.addEventListener('click', () => showStep(step.id));
    map.append(node);
  }
  return map;
}

// ---- Play-test ----

interface Test {
  story: Story;
  state: GameState;
  log: string[];
}
let test: Test | null = null;
let testRace = '';

function startTest(s: Story): void {
  const race = raceById(data, testRace) ?? data.races[0];
  const station = (s.trigger.on === 'board' || s.trigger.on === 'dock') && s.trigger.station
    ? s.trigger.station : data.startStation;
  const zone = data.stations.find((x) => x.id === station)?.zone ?? '';
  const state: GameState = {
    started: true, race: race?.id ?? null, time: data.startTime,
    reputation: { ...race?.modifiers.reputation }, flags: [], stories: { active: [], done: {} },
    credits: Math.max(0, data.startingCredits + (race?.modifiers.credits ?? 0)), cargo: {},
    zone, visitedSystems: [systemOfZone(data, zone)], docked: station,
    ship: { x: 0, y: 0, vx: 0, vy: 0, heading: 0 },
  };
  test = { story: structuredClone(s), state, log: [] };
  advance(startStory(state, data, [test.story], s.id));
}

function advance(r: { state: GameState; notices: string[] }): void {
  if (!test) return;
  test.state = r.state;
  test.log.push(...r.notices);
  drawSide();
}

/** Pretends the player has done what a goal asks. */
function reachGoal(goal: Goal): void {
  if (!test) return;
  const s = test.state;
  const next: GameState = goal.type === 'reach'
    ? { ...s, zone: goal.zone, docked: null }
    : {
        ...s, docked: goal.station,
        zone: data.stations.find((x) => x.id === goal.station)?.zone ?? s.zone,
        cargo: goal.type === 'deliver'
          ? { ...s.cargo, [goal.commodity]: Math.max(s.cargo[goal.commodity] ?? 0, goal.tonnes) }
          : s.cargo,
      };
  advance(checkGoals(next, data, [test.story]));
}

function runOutOfJumps(): void {
  if (!test) return;
  const stories = {
    ...test.state.stories,
    active: test.state.stories.active.map((a) => ({ ...a, jumpsLeft: 0 })),
  };
  advance(storyEvent({ ...test.state, stories }, data, [test.story], 'jump', () => 1));
}

function testPanel(s: Story): HTMLElement {
  const races = el('select', { onchange: (e) => { testRace = (e.target as HTMLSelectElement).value; } },
    ...data.races.map((r) => el('option', { value: r.id, textContent: r.name })));
  races.value = raceById(data, testRace)?.id ?? data.races[0]?.id ?? '';
  const box = el('section', { className: 'card' }, el('h2', {}, 'Play-test'),
    el('div', { className: 'actions' }, field('Play as', races),
      button(test ? 'Start over' : 'Start', () => startTest(s))));
  if (!test) return box;

  const { state, story, log } = test;
  const active = state.stories.active[0];
  const step = active && findStep(story, active.step);
  if (step?.type === 'message') {
    box.append(el('div', { className: 'say' },
      el('strong', {}, step.speaker || story.title), el('p', {}, step.text),
      ...step.choices.map((c, i) => {
        const blocked = choiceBlocked(state, data, c);
        return button(`${c.text || `Choice ${i + 1}`}${blocked ? ` (${blocked})` : ''}`, () => {
          const r = choose(state, data, [story], story.id, i);
          if (!('error' in r)) advance(r);
        }, { disabled: blocked !== null });
      })));
  }
  else if (step?.type === 'goal') {
    box.append(el('div', { className: 'say' },
      el('strong', {}, 'The player must'), el('p', {}, step.summary || describeGoal(data, step.goal)),
      button('They do it', () => reachGoal(step.goal)),
      step.jumpLimit > 0 && button('They run out of jumps', runOutOfJumps)));
  }
  else {
    const outcome = state.stories.done[story.id] ?? 'declined';
    box.append(el('p', {}, `The story ended: ${outcome}.`));
  }
  box.append(
    ...log.map((line) => el('p', { className: 'notice' }, line)),
    el('small', {}, [
      `${state.credits} credits`,
      ...Object.entries(state.cargo).map(([id, t]) => `${t} t ${nameOf(data.commodities, id)}`),
      ...Object.entries(state.reputation).filter(([, n]) => n)
        .map(([id, n]) => `${nameOf(data.factions, id)} ${n > 0 ? '+' : ''}${n}`),
      ...state.flags.map((f) => `"${f}"`),
    ].join(' · ')));
  return box;
}

// ---- Drawing ----

function drawList(): void {
  listBox.replaceChildren(
    button('New mission', () => createStory('mission')),
    button('New event', () => createStory('event')),
    ...works.map((w) => {
      const n = problemsIn(w.story).length;
      const state = n ? `${n} problem${n === 1 ? '' : 's'}` : w.story.draft ? 'Draft' : 'In the game';
      const item = button('', () => open(w), { className: `item${w === current ? ' current' : ''}` });
      item.append(el('span', {}, w.story.title || 'Untitled'),
        el('small', { className: n ? 'bad' : '' },
          `${w.story.kind === 'mission' ? 'Mission' : 'Event'} · ${state}${isDirty(w) ? ' · unsaved' : ''}`));
      return item;
    }));
}

function drawSide(): void {
  const w = current;
  if (!w) {
    sideBox.replaceChildren(status);
    return;
  }
  const problems = problemsIn(w.story);
  sideBox.replaceChildren(
    el('section', { className: 'card' },
      el('div', { className: 'actions' },
        button(isDirty(w) ? 'Save' : 'Saved', saveCurrent, { className: 'primary', disabled: !isDirty(w) }),
        button('Try in the game', () => void act('Started. Look at the game window.', async () => {
          if (isDirty(w)) await save(w);
          await api('POST', `/${w.story.id}/play`);
        }), { disabled: problems.length > 0, title: 'Saves, then starts this story in the running game' }),
        button('Duplicate', () => duplicate(w)),
        button('Delete', () => remove(w))),
      status),
    el('section', { className: 'card' }, el('h2', {}, 'Story map'), storyMap(w.story, problems)),
    el('section', { className: 'card' }, el('h2', {}, 'Problems'),
      ...(problems.length
        ? problems.map((p) => {
            const step = p.step !== null ? findStep(w.story, p.step) : undefined;
            return step
              ? button(`Step ${w.story.steps.indexOf(step) + 1}: ${p.message}`,
                () => showStep(step.id), { className: 'problem' })
              : el('p', { className: 'problem' }, p.message);
          })
        : [el('p', {}, 'None. This story is ready to play.')])),
    testPanel(w.story));
}

/** After typing: everything but the form. */
function edited(): void {
  drawList();
  drawSide();
}

/** After a change of structure: the form too, keeping the place on the page. */
function redraw(): void {
  const y = scrollY;
  drawForm();
  edited();
  scrollTo(0, y);
}

addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    if (current && isDirty(current)) saveCurrent();
  }
});
addEventListener('beforeunload', (e) => {
  if (works.some(isDirty)) e.preventDefault();
});

async function start(): Promise<void> {
  const answer = await api('GET', '') as { data: GameData; stories: Story[]; unreadable: string[] };
  data = answer.data;
  for (const story of answer.stories.filter(isStoryShape)) {
    works.push({ story, saved: JSON.stringify(story) });
  }
  app.replaceChildren(
    el('header', { className: 'top' }, el('h1', {}, 'Story editor'),
      el('a', { href: 'preview.html', target: 'game' }, 'Open the game preview')),
    el('div', { className: 'layout' }, listBox, formBox, sideBox));
  current = works[0] ?? null;
  redraw();
  if (answer.unreadable.length) say(`Could not read ${answer.unreadable.join('; ')}`, true);
}

start().catch((e: Error) => {
  app.replaceChildren(el('p', { className: 'empty' }, `The story editor could not start: ${e.message}`));
});
