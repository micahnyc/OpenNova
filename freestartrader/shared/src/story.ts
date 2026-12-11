// Stories: branching missions and events, written as data (data/stories/*.json) with
// the story editor. This file holds the format and the rules that run it, as pure
// functions, so the game and the editor's play-test behave the same.
//
// A story is a set of steps. A message step talks to the player and offers choices; a
// goal step waits until the player has done something; an end step finishes the story.

import type { GameData, GameState } from './index.js';
import { cargoUsed, shipFor } from './races.js';

// ---- Format ----

/** Something that must be true. Used to start stories and to unlock choices. */
export type Condition =
  | { type: 'credits'; atLeast: number }
  | { type: 'cargo'; commodity: string; tonnes: number }
  | { type: 'race'; race: string; is: boolean }
  | { type: 'reputation'; faction: string; atLeast: number }
  | { type: 'flag'; flag: string; is: boolean }
  | { type: 'story'; story: string; outcome: Outcome };

/** Something that changes. Negative amounts take away. */
export type Effect =
  | { type: 'credits'; amount: number }
  | { type: 'cargo'; commodity: string; tonnes: number }
  | { type: 'reputation'; faction: string; amount: number }
  | { type: 'flag'; flag: string; set: boolean };

/** What makes a story available. */
export type Trigger =
  /** Listed on a station's mission board; the player picks it. */
  | { on: 'board'; station: string }
  /** Happens on docking; an empty station means any. */
  | { on: 'dock'; station: string }
  /** Happens on arriving by jump; an empty zone means any. */
  | { on: 'jump'; zone: string }
  /** Happens as a new game begins. */
  | { on: 'newGame' };

export type Goal =
  | { type: 'dock'; station: string }
  /** Dock with the cargo aboard; it is handed over. */
  | { type: 'deliver'; station: string; commodity: string; tonnes: number }
  | { type: 'reach'; zone: string };

export interface Choice {
  text: string;
  requires: Condition[];
  effects: Effect[];
  /** Step to go to. */
  next: string;
}

export interface MessageStep {
  id: string;
  type: 'message';
  speaker: string;
  text: string;
  choices: Choice[];
}

export interface GoalStep {
  id: string;
  type: 'goal';
  /** What the player sees in their mission list. Empty: described from the goal. */
  summary: string;
  goal: Goal;
  /** Jumps allowed before it fails; 0 for no limit. */
  jumpLimit: number;
  /** Applied when the goal is met. */
  effects: Effect[];
  next: string;
  /** Step to go to when the jump limit runs out. Empty: the story just fails. */
  failNext: string;
}

export type Outcome = 'success' | 'failed';

export interface EndStep {
  id: string;
  type: 'end';
  /** Declined: as if it never began, so it can be offered again. */
  outcome: Outcome | 'declined';
  /** Shown to the player as a short notice. */
  text: string;
}

export type Step = MessageStep | GoalStep | EndStep;

export interface Story {
  /** Also the file name. Doesn't change once created, because saves refer to it. */
  id: string;
  kind: 'mission' | 'event';
  title: string;
  /** One or two lines for the mission board. */
  summary: string;
  author: string;
  /** Drafts can be play-tested but never appear in the game by themselves. */
  draft: boolean;
  trigger: Trigger;
  /** Percent chance each time the trigger happens. Not used for the mission board. */
  chance: number;
  requires: Condition[];
  /** Whether it can happen again after it has ended. */
  repeat: boolean;
  first: string;
  steps: Step[];
}

/** File-name-safe ids: lower case letters, digits and dashes. */
export const StoryIdPattern = /^[a-z0-9][a-z0-9-]{0,59}$/;

// ---- State ----

export interface ActiveStory {
  story: string;
  step: string;
  /** Jumps left on the current goal, or null without a limit. */
  jumpsLeft: number | null;
}

export interface StoryProgress {
  active: ActiveStory[];
  /** How finished stories ended. */
  done: Record<string, Outcome>;
}

/** A new state plus short notices for the player, such as how a mission ended. */
export interface StoryResult {
  state: GameState;
  notices: string[];
}

export type StoryEvent = 'dock' | 'jump' | 'newGame';

// ---- Conditions and effects ----

export function meets(state: GameState, c: Condition): boolean {
  switch (c.type) {
    case 'credits': return state.credits >= c.atLeast;
    case 'cargo': return (state.cargo[c.commodity] ?? 0) >= c.tonnes;
    case 'race': return (state.race === c.race) === c.is;
    case 'reputation': return (state.reputation[c.faction] ?? 0) >= c.atLeast;
    case 'flag': return state.flags.includes(c.flag) === c.is;
    case 'story': return state.stories.done[c.story] === c.outcome;
  }
}

const meetsAll = (state: GameState, cs: Condition[]): boolean => cs.every((c) => meets(state, c));

/**
 * Applies effects in order. Credits stop at zero and cargo at what the hold has or fits,
 * so a story can never leave the game in an impossible state.
 */
export function applyEffects(state: GameState, data: GameData, effects: Effect[]): GameState {
  let s = state;
  for (const e of effects) {
    switch (e.type) {
      case 'credits':
        s = { ...s, credits: Math.max(0, s.credits + e.amount) };
        break;
      case 'cargo': {
        const held = s.cargo[e.commodity] ?? 0;
        const room = Math.max(0, shipFor(data, s.race).cargoCapacity - cargoUsed(s));
        const now = Math.max(0, held + Math.min(e.tonnes, room));
        const cargo = { ...s.cargo, [e.commodity]: now };
        if (now === 0) delete cargo[e.commodity];
        s = { ...s, cargo };
        break;
      }
      case 'reputation': {
        const now = (s.reputation[e.faction] ?? 0) + e.amount;
        s = {
          ...s,
          reputation: { ...s.reputation, [e.faction]: Math.max(-100, Math.min(100, now)) },
        };
        break;
      }
      case 'flag': {
        const others = s.flags.filter((f) => f !== e.flag);
        s = { ...s, flags: e.set ? [...others, e.flag] : others };
        break;
      }
    }
  }
  return s;
}

/** Why the player can't pick a choice right now, or null if they can. */
export function choiceBlocked(state: GameState, data: GameData, choice: Choice): string | null {
  for (const c of choice.requires) {
    if (!meets(state, c)) return `Needs ${describeCondition(data, c)}`;
  }
  // The effects must work in full: the player can pay, and the cargo fits.
  let s = state;
  for (const e of choice.effects) {
    if (e.type === 'credits' && s.credits + e.amount < 0) return `Needs ${-e.amount} credits`;
    if (e.type === 'cargo') {
      const name = nameOf(data.commodities, e.commodity);
      if ((s.cargo[e.commodity] ?? 0) + e.tonnes < 0) return `Needs ${-e.tonnes} t of ${name}`;
      if (cargoUsed(s) + e.tonnes > shipFor(data, s.race).cargoCapacity) {
        return `Needs ${e.tonnes} t of free cargo space`;
      }
    }
    s = applyEffects(s, data, [e]);
  }
  return null;
}

// ---- Running stories ----

export const findStory = (stories: Story[], id: string): Story | undefined =>
  stories.find((s) => s.id === id);
export const findStep = (story: Story, id: string): Step | undefined =>
  story.steps.find((s) => s.id === id);

/** Whether a story may begin now, leaving its trigger and chance aside. */
export function canStart(state: GameState, story: Story): boolean {
  return !story.draft
    && !state.stories.active.some((a) => a.story === story.id)
    && (story.repeat || !(story.id in state.stories.done))
    && meetsAll(state, story.requires);
}

/** Stories on the mission board of the station the player is docked at. */
export function boardStories(state: GameState, stories: Story[]): Story[] {
  return stories.filter((s) => s.trigger.on === 'board' && s.trigger.station === state.docked
    && canStart(state, s));
}

function setActive(state: GameState, story: string, next: ActiveStory | null): GameState {
  const others = state.stories.active.filter((a) => a.story !== story);
  return {
    ...state,
    stories: { ...state.stories, active: next ? [...others, next] : others },
  };
}

function finish(state: GameState, story: Story, outcome: EndStep['outcome']): GameState {
  const s = setActive(state, story.id, null);
  if (outcome === 'declined') return s;
  return { ...s, stories: { ...s.stories, done: { ...s.stories.done, [story.id]: outcome } } };
}

/** Moves a story to a step; an end step finishes it. */
function enter(state: GameState, story: Story, stepId: string): StoryResult {
  const step = findStep(story, stepId);
  if (!step) return { state: finish(state, story, 'failed'), notices: [] };
  if (step.type === 'end') {
    const heading = story.kind === 'mission' && step.outcome !== 'declined'
      ? `${story.title}: ${step.outcome === 'success' ? 'complete' : 'failed'}. ` : '';
    const notice = `${heading}${step.text}`.trim();
    return { state: finish(state, story, step.outcome), notices: notice ? [notice] : [] };
  }
  const jumpsLeft = step.type === 'goal' && step.jumpLimit > 0 ? step.jumpLimit : null;
  return {
    state: setActive(state, story.id, { story: story.id, step: stepId, jumpsLeft }),
    notices: [],
  };
}

/** Starts a story whatever its trigger says; callers check canStart where it matters. */
export function startStory(
  state: GameState, data: GameData, stories: Story[], id: string,
): StoryResult {
  const story = findStory(stories, id);
  if (!story) return { state, notices: [] };
  const r = enter(state, story, story.first);
  return checkGoals(r.state, data, stories, r.notices);
}

/** Picks a choice on the message a story is showing. */
export function choose(
  state: GameState, data: GameData, stories: Story[], id: string, index: number,
): StoryResult | { error: string } {
  const story = findStory(stories, id);
  const active = state.stories.active.find((a) => a.story === id);
  const step = story && active && findStep(story, active.step);
  const choice = step?.type === 'message' ? step.choices[index] : undefined;
  if (!story || !choice) return { error: 'That choice is no longer available' };
  const blocked = choiceBlocked(state, data, choice);
  if (blocked) return { error: blocked };
  const r = enter(applyEffects(state, data, choice.effects), story, choice.next);
  return checkGoals(r.state, data, stories, r.notices);
}

export function goalMet(state: GameState, goal: Goal): boolean {
  switch (goal.type) {
    case 'dock': return state.docked === goal.station;
    case 'deliver':
      return state.docked === goal.station && (state.cargo[goal.commodity] ?? 0) >= goal.tonnes;
    case 'reach': return state.zone === goal.zone;
  }
}

/** Completes every goal the state satisfies. Call after anything that changes state. */
export function checkGoals(
  state: GameState, data: GameData, stories: Story[], notices: string[] = [],
): StoryResult {
  let s = state;
  const out = [...notices];
  // Completing one goal can satisfy the next; the limit stops a story that loops.
  for (let pass = 0; pass < 50; pass++) {
    let moved = false;
    for (const a of s.stories.active) {
      const story = findStory(stories, a.story);
      const step = story && findStep(story, a.step);
      if (!story || step?.type !== 'goal' || !goalMet(s, step.goal)) continue;
      if (step.goal.type === 'deliver') {
        s = applyEffects(s, data, [
          { type: 'cargo', commodity: step.goal.commodity, tonnes: -step.goal.tonnes },
        ]);
      }
      const r = enter(applyEffects(s, data, step.effects), story, step.next);
      s = r.state;
      out.push(...r.notices);
      moved = true;
      break;
    }
    if (!moved) break;
  }
  return { state: s, notices: out };
}

/** Uses up one jump on every goal with a limit, failing those that run out. */
function countJump(state: GameState, stories: Story[]): StoryResult {
  let s = state;
  const notices: string[] = [];
  for (const a of state.stories.active) {
    const story = findStory(stories, a.story);
    const step = story && findStep(story, a.step);
    if (!story || step?.type !== 'goal' || a.jumpsLeft === null) continue;
    if (a.jumpsLeft > 0) {
      s = setActive(s, a.story, { ...a, jumpsLeft: a.jumpsLeft - 1 });
    }
    else if (step.failNext) {
      const r = enter(s, story, step.failNext);
      s = r.state;
      notices.push(...r.notices);
    }
    else {
      s = finish(s, story, 'failed');
      notices.push(`${story.title}: failed. You ran out of time.`);
    }
  }
  return { state: s, notices };
}

/**
 * Call after the player docks, jumps or begins a game: moves goals on, then may start
 * one waiting story. `random` returns 0 to 1.
 */
export function storyEvent(
  state: GameState, data: GameData, stories: Story[], event: StoryEvent,
  random: () => number = Math.random,
): StoryResult {
  let r: StoryResult = { state, notices: [] };
  if (event === 'jump') r = countJump(r.state, stories);
  r = checkGoals(r.state, data, stories, r.notices);

  const ready = stories.filter((s) => {
    const t = s.trigger;
    if (t.on !== event || !canStart(r.state, s)) return false;
    if (t.on === 'dock' && t.station && t.station !== r.state.docked) return false;
    if (t.on === 'jump' && t.zone && t.zone !== r.state.zone) return false;
    return random() * 100 < s.chance;
  });
  // One at a time, so a busy station doesn't bury the player in messages.
  const pick = ready[Math.floor(random() * ready.length)];
  if (!pick) return r;
  const started = startStory(r.state, data, stories, pick.id);
  return { state: started.state, notices: [...r.notices, ...started.notices] };
}

/** Gives up on a story that is under way. */
export function abandonStory(state: GameState, stories: Story[], id: string): StoryResult {
  const story = findStory(stories, id);
  if (!story || !state.stories.active.some((a) => a.story === id)) return { state, notices: [] };
  return { state: finish(state, story, 'failed'), notices: [`${story.title}: abandoned.`] };
}

/** Drops progress in stories or steps that no longer exist, after an edit or a load. */
export function pruneStories(state: GameState, stories: Story[]): GameState {
  const active = state.stories.active.filter((a) => {
    const story = findStory(stories, a.story);
    return story !== undefined && findStep(story, a.step) !== undefined;
  });
  return active.length === state.stories.active.length
    ? state : { ...state, stories: { ...state.stories, active } };
}

// ---- Words ----

export const nameOf = (list: { id: string; name: string }[], id: string): string =>
  list.find((x) => x.id === id)?.name ?? id;

export function describeCondition(data: GameData, c: Condition): string {
  switch (c.type) {
    case 'credits': return `${c.atLeast} credits`;
    case 'cargo': return `${c.tonnes} t of ${nameOf(data.commodities, c.commodity)}`;
    case 'race': return `${c.is ? '' : 'a race other than '}${nameOf(data.races, c.race)}`;
    case 'reputation':
      return `${c.atLeast} standing with ${nameOf(data.factions, c.faction)}`;
    case 'flag': return `${c.is ? '' : 'not '}"${c.flag}"`;
    case 'story':
      return `"${c.story}" to have ${c.outcome === 'success' ? 'succeeded' : 'failed'}`;
  }
}

export function describeGoal(data: GameData, g: Goal): string {
  switch (g.type) {
    case 'dock': return `Dock at ${nameOf(data.stations, g.station)}`;
    case 'deliver':
      return `Deliver ${g.tonnes} t of ${nameOf(data.commodities, g.commodity)} to ${nameOf(data.stations, g.station)}`;
    case 'reach': return `Reach ${nameOf(data.zones, g.zone)}`;
  }
}

// ---- Checking ----

export interface Problem {
  /** Step the problem is in, or null for the story's own settings. */
  step: string | null;
  message: string;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isList = (v: unknown): v is Record<string, unknown>[] =>
  Array.isArray(v) && v.every(isObject);
const hasStrings = (v: Record<string, unknown>, ...keys: string[]): boolean =>
  keys.every((k) => typeof v[k] === 'string');

function isStepShape(s: Record<string, unknown>): boolean {
  if (!hasStrings(s, 'id')) return false;
  if (s['type'] === 'end') return hasStrings(s, 'text', 'outcome');
  if (s['type'] === 'goal') {
    return hasStrings(s, 'summary', 'next', 'failNext') && typeof s['jumpLimit'] === 'number'
      && isObject(s['goal']) && isList(s['effects']);
  }
  return s['type'] === 'message' && hasStrings(s, 'speaker', 'text') && isList(s['choices'])
    && s['choices'].every((c) =>
      hasStrings(c, 'text', 'next') && isList(c['requires']) && isList(c['effects']));
}

/** Whether parsed JSON has a story's overall shape, before looking at what it says. */
export function isStoryShape(v: unknown): v is Story {
  return isObject(v) && hasStrings(v, 'id', 'kind', 'title', 'summary', 'author', 'first')
    && typeof v['draft'] === 'boolean' && typeof v['repeat'] === 'boolean'
    && typeof v['chance'] === 'number' && isObject(v['trigger'])
    && isList(v['requires']) && isList(v['steps']) && v['steps'].every(isStepShape);
}

/** Every step a step can lead to. */
export function nextSteps(s: Step): string[] {
  if (s.type === 'message') return s.choices.map((c) => c.next).filter(Boolean);
  if (s.type === 'goal') return [s.next, s.failNext].filter(Boolean);
  return [];
}

/** Everything that would stop a story from working, in words a writer can act on. */
export function checkStory(story: Story, data: GameData, allIds: string[]): Problem[] {
  const problems: Problem[] = [];
  let step: string | null = null;
  const add = (message: string) => problems.push({ step, message });
  const known = (list: { id: string }[], id: string, what: string) => {
    if (!id) add(`Pick a ${what}`);
    else if (!list.some((x) => x.id === id)) add(`There is no ${what} called "${id}"`);
  };
  const positive = (n: number, what: string) => {
    if (!(n > 0)) add(`${what} must be more than 0`);
  };
  const named = (flag: string) => {
    if (!flag?.trim()) add('Give the flag a name');
  };
  const changes = (n: number, what: string) => {
    if (!Number.isFinite(n) || n === 0) add(`A ${what} change of 0 does nothing`);
  };

  const conditions = (cs: Condition[]) => cs.forEach((c) => {
    switch (c.type) {
      case 'credits': positive(c.atLeast, 'Credits needed'); break;
      case 'cargo':
        known(data.commodities, c.commodity, 'commodity');
        positive(c.tonnes, 'Tonnes needed');
        break;
      case 'race': known(data.races, c.race, 'race'); break;
      case 'reputation':
        known(data.factions, c.faction, 'faction');
        if (!Number.isFinite(c.atLeast)) add('Standing needs a number');
        break;
      case 'flag': named(c.flag); break;
      case 'story': known(allIds.map((id) => ({ id })), c.story, 'story'); break;
      default: add('Unknown kind of condition');
    }
  });
  const effects = (es: Effect[]) => es.forEach((e) => {
    switch (e.type) {
      case 'credits': changes(e.amount, 'credits'); break;
      case 'cargo':
        known(data.commodities, e.commodity, 'commodity');
        if (!Number.isInteger(e.tonnes)) add('Cargo changes by whole tonnes');
        else changes(e.tonnes, 'cargo');
        break;
      case 'reputation':
        known(data.factions, e.faction, 'faction');
        changes(e.amount, 'standing');
        break;
      case 'flag': named(e.flag); break;
      default: add('Unknown kind of effect');
    }
  });
  const leadsTo = (id: string, from: string) => {
    if (!id) add(`${from} doesn't lead anywhere yet`);
    else if (!findStep(story, id)) add(`${from} leads to a step that no longer exists`);
  };

  if (!StoryIdPattern.test(story.id)) {
    add('The id may only use lower case letters, digits and dashes');
  }
  if (!story.title.trim()) add('Give the story a title');
  const t = story.trigger;
  if (t.on === 'board') {
    known(data.stations, t.station, 'station');
    if (!story.summary.trim()) add('Write a summary for the mission board');
  }
  else {
    if (t.on === 'dock' && t.station) known(data.stations, t.station, 'station');
    if (t.on === 'jump' && t.zone) known(data.zones, t.zone, 'zone');
    if (!(story.chance > 0 && story.chance <= 100)) add('Chance must be between 1 and 100');
  }
  conditions(story.requires);
  if (!findStep(story, story.first)) add('Pick the step the story starts with');
  if (new Set(story.steps.map((s) => s.id)).size !== story.steps.length) {
    add('Two steps share an id');
  }

  for (const s of story.steps) {
    step = s.id;
    if (s.type === 'message') {
      if (!s.text.trim()) add('The message has no text');
      if (!s.choices.length) add('Add a choice, or the player is stuck here');
      s.choices.forEach((c, i) => {
        const text = c.text.trim();
        if (!text) add(`Choice ${i + 1} has no text`);
        conditions(c.requires);
        effects(c.effects);
        leadsTo(c.next, text ? `"${text}"` : `Choice ${i + 1}`);
      });
      // The player must always be able to get past a message.
      const free = (c: Choice) => !c.requires.length && !c.effects.some(
        (e) => (e.type === 'credits' && e.amount < 0) || e.type === 'cargo',
      );
      if (s.choices.length && !s.choices.some(free)) {
        add('Every choice costs or needs something, so a player could get stuck. Add one that anyone can pick');
      }
    }
    else if (s.type === 'goal') {
      if (s.goal.type === 'reach') known(data.zones, s.goal.zone, 'zone');
      else known(data.stations, s.goal.station, 'station');
      if (s.goal.type === 'deliver') {
        known(data.commodities, s.goal.commodity, 'commodity');
        if (!Number.isInteger(s.goal.tonnes) || s.goal.tonnes <= 0) {
          add('Deliver a whole number of tonnes');
        }
      }
      if (!Number.isInteger(s.jumpLimit) || s.jumpLimit < 0) {
        add('The jump limit must be 0 or more');
      }
      effects(s.effects);
      leadsTo(s.next, 'Reaching the goal');
      if (s.failNext) leadsTo(s.failNext, 'Running out of jumps');
    }
  }

  // Steps nothing leads to, and stories that can never finish.
  const reached = new Set<string>();
  const queue = [story.first];
  while (queue.length) {
    const s = findStep(story, queue.pop()!);
    if (!s || reached.has(s.id)) continue;
    reached.add(s.id);
    queue.push(...nextSteps(s));
  }
  for (const s of story.steps) {
    step = s.id;
    if (!reached.has(s.id)) add('Nothing leads to this step');
  }
  step = null;
  if (reached.size && ![...reached].some((id) => findStep(story, id)?.type === 'end')) {
    add('The story never reaches an end step');
  }
  return problems;
}
