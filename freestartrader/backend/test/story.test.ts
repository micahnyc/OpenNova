import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameState, GoalStep, Story, StoryResult } from '@freestartrader/shared';
import {
  boardStories, checkStory, choiceBlocked, choose, isStoryShape, priceFor, pruneStories, shipFor,
  startStory, storyEvent,
} from '@freestartrader/shared';
import { buy, newGame, sell } from '../src/game/rules.ts';
import { data, Start, stories } from './data.ts';

const always = () => 0;
const never = () => 0.999;
const game = (race = 'ledgerfolk'): GameState => newGame(data, Start, race);
const mission = stories.find((s) => s.id === 'thirsty-highlands')!;
const event = stories.find((s) => s.id === 'stray-signal')!;
const copy = (s: Story): Story => structuredClone(s);

function picked(r: StoryResult | { error: string }): StoryResult {
  if ('error' in r) assert.fail(r.error);
  return r;
}

/** The mission taken, with the water aboard. */
function underWay(): GameState {
  const offered = startStory(game(), data, stories, mission.id).state;
  return picked(choose(offered, data, stories, mission.id, 0)).state;
}

test('every race is sound, and no race can profit without moving', () => {
  for (const race of data.races) {
    for (const f of Object.keys(race.modifiers.reputation ?? {})) {
      assert.ok(data.factions.some((x) => x.id === f), `${race.id}: ${f}`);
    }
    assert.ok(shipFor(data, race.id).cargoCapacity > 0);
    assert.ok(game(race.id).credits > 0);
    for (const s of data.stations) {
      for (const c of Object.keys(s.market)) {
        const p = priceFor(data, race.id, s, c)!;
        assert.ok(p.sell <= p.buy, `${race.id} at ${s.id}: ${p.sell} > ${p.buy}`);
      }
    }
  }
});

test('races change credits, prices, the hold and standing', () => {
  assert.equal(game('lumen-scholars').credits, data.startingCredits - 400);
  assert.equal(game('reaver-kin').reputation['concord'], -40);
  const b = buy(game('tollwrights'), data, 'water', 1);
  assert.ok(b.ok && b.state.credits === 1000 - 108);
  const rich = { ...game('caravan-kin'), credits: 1e6 };
  assert.equal(buy(rich, data, 'water', 28).ok, true);
  assert.equal(buy(rich, data, 'water', 29).ok, false);
  const s = sell({ ...game('ledgerfolk'), cargo: { water: 1 } }, data, 'water', 1);
  assert.ok(s.ok && s.state.credits === 1000 + 110);
});

test('the stories that ship with the game have no problems', () => {
  for (const s of stories) {
    assert.ok(isStoryShape(s), s.id);
    assert.deepEqual(checkStory(s, data, stories.map((x) => x.id)), [], s.id);
  }
});

test('a mission from the board: accept, deliver in time, get paid', () => {
  assert.deepEqual(boardStories(game(), stories).map((s) => s.id), [mission.id]);
  let s = underWay();
  assert.equal(s.cargo['water'], 6);
  assert.equal(boardStories(s, stories).length, 0, 'taken missions leave the board');
  s = storyEvent({ ...s, zone: 'lunar-orbit', docked: null }, data, stories, 'jump', never).state;
  assert.equal(s.stories.active[0]?.jumpsLeft, 0);
  s = storyEvent({ ...s, docked: 'highland' }, data, stories, 'dock', never).state;
  assert.equal(s.cargo['water'], undefined, 'the cargo is handed over');
  const r = picked(choose(s, data, stories, mission.id, 0));
  assert.equal(r.state.credits, 1600);
  assert.equal(r.state.stories.done[mission.id], 'success');
  assert.equal(r.state.stories.active.length, 0);
  assert.match(r.notices[0]!, /complete/);
  assert.equal(boardStories({ ...r.state, docked: 'meridian' }, stories).length, 0);
});

test('turning a mission down leaves it on the board', () => {
  const offered = startStory(game(), data, stories, mission.id).state;
  const s = picked(choose(offered, data, stories, mission.id, 1)).state;
  assert.equal(s.stories.active.length, 0);
  assert.equal(boardStories(s, stories).length, 1);
});

test('a mission fails when its jumps run out', () => {
  let s: GameState = { ...underWay(), docked: null };
  s = storyEvent(s, data, stories, 'jump', never).state;
  const r = storyEvent(s, data, stories, 'jump', never);
  assert.equal(r.state.stories.done[mission.id], 'failed');
  assert.match(r.notices[0]!, /failed/);
});

test('a choice is blocked when the player cannot pay or carry what it gives', () => {
  const step = mission.steps[0]!;
  assert.ok(step.type === 'message');
  assert.equal(choiceBlocked(game(), data, step.choices[0]!), null);
  assert.match(choiceBlocked({ ...game(), cargo: { water: 18 } }, data, step.choices[0]!)!, /space/);
  const costly = { ...step.choices[0]!, effects: [{ type: 'credits' as const, amount: -5000 }] };
  assert.match(choiceBlocked(game(), data, costly)!, /5000 credits/);
});

test('race-only choices open for that race alone', () => {
  const at = (race: string) => startStory(game(race), data, stories, event.id).state;
  assert.ok('error' in choose(at('ledgerfolk'), data, stories, event.id, 2));
  const r = picked(choose(at('lumen-scholars'), data, stories, event.id, 2));
  assert.deepEqual(r.state.flags, ['read the beacon']);
});

test('events follow their trigger, chance, draft setting and repeat setting', () => {
  const s = game();
  const started = (list: Story[], on: 'jump' | 'dock', rng: () => number, from = s) =>
    storyEvent(from, data, list, on, rng).state.stories.active.length;
  assert.equal(started([event], 'jump', always), 1);
  assert.equal(started([event], 'jump', never), 0);
  assert.equal(started([event], 'dock', always), 0);
  assert.equal(started([{ ...event, draft: true }], 'jump', always), 0);
  const over = { ...s, stories: { active: [], done: { [event.id]: 'success' as const } } };
  assert.equal(started([event], 'jump', always, over), 0);
  assert.equal(started([{ ...event, repeat: true }], 'jump', always, over), 1);
});

test('a goal that loops back to itself cannot hang the game', () => {
  const loop = copy(mission);
  const goal = loop.steps.find((x): x is GoalStep => x.type === 'goal')!;
  goal.goal = { type: 'dock', station: 'meridian' };
  goal.next = goal.id;
  loop.first = goal.id;
  assert.equal(startStory(game(), data, [loop], loop.id).state.stories.active.length, 1);
});

test('progress in stories that were deleted or rewritten is dropped', () => {
  assert.equal(pruneStories(underWay(), []).stories.active.length, 0);
  assert.equal(pruneStories(underWay(), stories).stories.active.length, 1);
});

test('checking finds the mistakes a writer is likely to make', () => {
  const problems = (edit: (s: Story) => void) => {
    const s = copy(mission);
    edit(s);
    return checkStory(s, data, stories.map((x) => x.id)).map((p) => p.message).join(' | ');
  };
  assert.match(problems((s) => { s.title = ' '; }), /title/);
  assert.match(problems((s) => { s.first = 'nope'; }), /starts with/);
  assert.match(problems((s) => { s.steps = s.steps.filter((x) => x.id !== 'paid'); }), /no longer exists/);
  assert.match(problems((s) => { s.trigger = { on: 'board', station: 'atlantis' }; }), /atlantis/);
  assert.match(problems((s) => { if (s.steps[0]!.type === 'message') s.steps[0]!.choices.pop(); }),
    /Nothing leads|get stuck/);
  assert.match(problems((s) => { if (s.steps[0]!.type === 'message') s.steps[0]!.choices[0]!.next = ''; }),
    /lead anywhere/);
});
