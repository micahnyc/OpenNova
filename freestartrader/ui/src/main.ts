// Free Star Trader UI: renders backend state and sends player intents. No game rules here.

import {
  boardStories,
  cargoUsed,
  choiceBlocked,
  type Controls,
  describeGoal,
  findStep,
  findStory,
  type GameData,
  GameSocketPath,
  type GameState,
  type Intent,
  type MessageStep,
  nameOf,
  priceFor,
  raceById,
  type ServerMessage,
  shipFor,
  type Situation,
  type Story,
} from '@freestartrader/shared';
import type { Preview } from './preview.js';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;
const hud = document.createElement('section');
hud.id = 'hud';
hud.className = 'panel';
const toasts = document.createElement('div');
toasts.id = 'toasts';
/** Messages from stories, over the ship view. */
const comms = document.createElement('section');
comms.id = 'comms';
/** The race picker. */
const startScreen = document.createElement('section');
startScreen.id = 'start';
document.body.append(hud, comms, startScreen, toasts);

// preview.html asks for a 3D view of its own; inside OpenSpace the page stays clear.
let preview: Preview | null = null;
if (document.documentElement.dataset['preview'] !== undefined) {
  import('./preview.js')
    .then((m) => { preview = new m.Preview(document.body); })
    .catch((e: Error) => showToast(`No 3D preview: ${e.message}`, true));
}

let socket: WebSocket | null = null;
let data: GameData | null = null;
let state: GameState | null = null;
let situation: Situation | null = null;
let stories: Story[] = [];
let engineConnected = false;
/** The player asked for a new game and is picking a race again. */
let picking = false;
let saveSlots: string[] = [];
let saveName = 'pilot';
/** Set when the side panels need redrawing; the HUD redraws on every update. */
let panelsDirty = true;

function send(intent: Intent): void {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(intent));
}

function connect(): void {
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${scheme}://${location.host}${GameSocketPath}`);
  socket = ws;
  ws.addEventListener('open', () => send({ type: 'listSaves' }));
  ws.addEventListener('message', (e) => handle(JSON.parse(e.data) as ServerMessage));
  ws.addEventListener('close', () => {
    socket = null;
    state = null;
    panelsDirty = true;
    render();
    setTimeout(connect, 2000);
  });
}

function handle(message: ServerMessage): void {
  switch (message.type) {
    case 'data':
      data = message.data;
      panelsDirty = true;
      break;
    case 'stories':
      stories = message.stories;
      panelsDirty = true;
      break;
    case 'state': {
      const before = state;
      state = message.state;
      situation = message.situation;
      engineConnected = message.engineConnected;
      // Redraw the panels only when something they show changed: all but the motion.
      const shown = (s: GameState) => JSON.stringify({ ...s, time: null, ship: null });
      if (!before || shown(before) !== shown(state)) panelsDirty = true;
      if (data) preview?.update(data, state, message.clock.paused);
      break;
    }
    case 'saves':
      saveSlots = message.slots;
      panelsDirty = true;
      break;
    case 'notice':
      showToast(message.message);
      return;
    case 'error':
      showToast(message.message, true);
      return;
  }
  render();
}

// ---- Keyboard flight ----

// Matched on the Windows virtual-key code (KeyboardEvent.keyCode). OpenSpace's browser
// overlay sets that correctly but passes macOS native key codes, so `event.code` is
// wrong inside OpenSpace on Windows; `code` is kept as a fallback for normal browsers.
const keyCodeMap: Record<number, keyof Controls> = {
  87: 'thrust', 38: 'thrust', // W, Up
  65: 'left', 37: 'left', // A, Left
  68: 'right', 39: 'right', // D, Right
  83: 'brake', 40: 'brake', // S, Down
};
const codeMap: Record<string, keyof Controls> = {
  KeyW: 'thrust', ArrowUp: 'thrust',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyS: 'brake', ArrowDown: 'brake',
};
const controls: Controls = { thrust: false, left: false, right: false, brake: false };

function setKey(e: KeyboardEvent, down: boolean): void {
  if (e.target instanceof HTMLInputElement) return;
  // 1 to 9 answer the message on screen.
  const choice = e.keyCode - 49;
  if (down && !e.repeat && choice >= 0 && choice < 9) {
    const button = comms.querySelectorAll('button')[choice];
    if (button && !button.disabled) button.click();
    return;
  }
  const control = keyCodeMap[e.keyCode] ?? codeMap[e.code];
  if (!control) return;
  e.preventDefault();
  if (controls[control] === down) return;
  controls[control] = down;
  sendControls();
}
function sendControls(): void {
  send({ type: 'controls', controls: { ...controls } });
  preview?.setControls({ ...controls });
}
window.addEventListener('keydown', (e) => setKey(e, true));
window.addEventListener('keyup', (e) => setKey(e, false));
window.addEventListener('blur', () => {
  for (const k of Object.keys(controls) as (keyof Controls)[]) controls[k] = false;
  sendControls();
});

// ---- Rendering ----

function showToast(text: string, error = false): void {
  const toast = el('div', { className: `toast${error ? ' error' : ''}`, textContent: text });
  toasts.append(toast);
  // Long enough to read: mission endings can be a couple of sentences.
  setTimeout(() => toast.remove(), 3000 + text.length * 50);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function row(label: string, value: Node | string): HTMLElement {
  return el('div', { className: 'row' }, el('span', {}, label), el('span', { className: 'value' }, value));
}

function formatDistance(metres: number): string {
  return metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`;
}

const stationName = (id: string) => data?.stations.find((s) => s.id === id)?.name ?? id;
const zoneName = (id: string) => data?.zones.find((z) => z.id === id)?.name ?? id;

/** Angle from the ship's nose to the nearest station, in degrees; 0 is straight ahead. */
function bearingToNearest(s: GameState, sit: Situation): number | null {
  const station = sit.nearest && data?.stations.find((st) => st.id === sit.nearest!.station);
  if (!station) return null;
  const toStation = Math.atan2(station.position[1] - s.ship.y, station.position[0] - s.ship.x);
  return ((toStation - s.ship.heading) * 180) / Math.PI;
}

function renderHud(s: GameState, sit: Situation): void {
  const children: (Node | string)[] = [
    el('h2', {}, zoneName(s.zone)),
  ];
  if (s.docked) {
    children.push(el('div', { className: 'big' }, `Docked`), row('At', stationName(s.docked)));
  }
  else {
    children.push(el('div', { className: 'big' }, `${Math.round(sit.speed)} m/s`));
    if (sit.nearest) {
      const bearing = bearingToNearest(s, sit) ?? 0;
      // Screen up is straight ahead; a positive bearing is to the left.
      const arrow = el('div', { className: 'arrow' }, el('span', { textContent: '▲' }));
      (arrow.firstChild as HTMLElement).style.transform = `rotate(${-bearing}deg)`;
      children.push(el('div', { className: 'bearing' }, arrow, el('div', {},
        el('div', {}, stationName(sit.nearest.station)),
        el('div', { className: sit.dockable ? 'dockable' : 'value' },
          `${formatDistance(sit.nearest.distance)}${sit.dockable ? ' · can dock' : ''}`))));
    }
    children.push(el('div', { className: 'keys' },
      el('kbd', {}, 'W'), ' thrust  ', el('kbd', {}, 'A'), el('kbd', {}, 'D'), ' turn  ',
      el('kbd', {}, 'S'), ' brake'));
  }
  children.push(el('div', { className: 'row' },
    preview ? el('span', {}, 'Browser preview')
      : el('span', {}, el('span', { className: `dot${engineConnected ? ' on' : ''}` }),
        engineConnected ? 'OpenSpace' : 'No engine'),
    el('span', { className: 'value' }, new Date(s.time).toISOString().slice(0, 16).replace('T', ' '))));
  hud.replaceChildren(...children);
}

function shipPanel(s: GameState): HTMLElement {
  const d = data!;
  const race = raceById(d, s.race);
  const standing = Object.entries(s.reputation).filter(([, n]) => n !== 0);
  return el('section', { className: 'panel' },
    el('h2', {}, d.ship.name),
    ...(race ? [row('Race', race.name)] : []),
    row('Credits', Math.floor(s.credits).toLocaleString()),
    row('Cargo', `${cargoUsed(s)} / ${shipFor(d, s.race).cargoCapacity} t`),
    ...Object.entries(s.cargo).map(([id, t]) => row(nameOf(d.commodities, id), `${t} t`)),
    ...standing.map(([id, n]) => row(nameOf(d.factions, id), `${n > 0 ? '+' : ''}${n}`)));
}

/** Goals the player is working on. */
function missionsPanel(s: GameState): HTMLElement[] {
  const items = s.stories.active.flatMap((a) => {
    const story = findStory(stories, a.story);
    const step = story && findStep(story, a.step);
    if (!story || step?.type !== 'goal') return [];
    const left = a.jumpsLeft;
    return [el('div', { className: 'mission' },
      el('strong', {}, story.title),
      el('span', {}, step.summary || describeGoal(data!, step.goal)),
      ...(left === null ? [] : [el('span', { className: left ? 'price' : 'price warn' },
        left ? `${left} jump${left === 1 ? '' : 's'} left` : 'Fails on your next jump')]),
      el('button', {
        textContent: 'Abandon',
        onclick: () => send({ type: 'abandonStory', story: story.id }),
      }))];
  });
  return items.length
    ? [el('section', { className: 'panel' }, el('h2', {}, 'Missions'), ...items)] : [];
}

/** The message a story is showing, if any, with the player's answers. */
function renderComms(s: GameState): void {
  const showing = s.stories.active
    .map((a) => ({ story: findStory(stories, a.story), step: a.step }))
    .map(({ story, step }) => ({ story, step: story && findStep(story, step) }))
    .find((x): x is { story: Story; step: MessageStep } => x.step?.type === 'message');
  comms.hidden = !showing;
  comms.replaceChildren();
  if (!showing) return;
  const { story, step } = showing;
  comms.append(
    el('div', { className: 'comms-title' }, story.title),
    el('h3', {}, step.speaker || story.title),
    el('p', {}, step.text),
    ...step.choices.map((c, i) => {
      const blocked = choiceBlocked(s, data!, c);
      return el('button', {
        disabled: blocked !== null,
        onclick: () => send({ type: 'choose', story: story.id, choice: i }),
      }, el('kbd', {}, String(i + 1)), ` ${c.text}`,
      ...(blocked ? [el('span', { className: 'price' }, ` (${blocked})`)] : []));
    }));
}

function renderStart(s: GameState): void {
  startScreen.hidden = s.started && !picking;
  startScreen.replaceChildren();
  if (startScreen.hidden) return;
  startScreen.append(
    el('h1', {}, 'Free Star Trader'),
    el('p', {}, 'Choose who you are. Everyone starts with the same ship at Meridian Station.'),
    el('div', { className: 'races' }, ...data!.races.map((r) => el('button', {
      className: 'race',
      onclick: () => {
        picking = false;
        panelsDirty = true;
        send({ type: 'newGame', race: r.id });
      },
    },
    el('span', { className: 'price' }, r.playstyle),
    el('strong', {}, r.name),
    el('span', {}, r.description),
    el('span', { className: 'good' }, `+ ${r.bonus}`),
    el('span', { className: 'bad' }, `− ${r.weakness}`)))),
    el('div', { className: 'stack' },
      ...saveSlots.map((slot) => el('button', {
        textContent: `Load ${slot}`,
        onclick: () => { picking = false; send({ type: 'load', slot }); },
      })),
      ...(s.started ? [el('button', {
        textContent: 'Back to the game',
        onclick: () => { picking = false; panelsDirty = true; render(); },
      })] : [])));
}

function stationPanel(s: GameState): HTMLElement {
  const station = data!.stations.find((st) => st.id === s.docked)!;
  const market = el('div', { className: 'market' });
  for (const id of Object.keys(station.market)) {
    const price = priceFor(data!, s.race, station, id)!;
    const name = nameOf(data!.commodities, id);
    const held = s.cargo[id] ?? 0;
    market.append(
      el('div', { className: 'commodity' },
        el('span', {}, name),
        el('span', { className: 'price' }, `Buy ${price.buy} cr/t · sell ${price.sell} cr/t · you have ${held} t`)),
      el('div', { className: 'stack' },
        el('button', { textContent: 'Buy 1', onclick: () => send({ type: 'buy', commodity: id, tonnes: 1 }) }),
        el('button', { textContent: 'Buy 5', onclick: () => send({ type: 'buy', commodity: id, tonnes: 5 }) })),
      el('div', { className: 'stack' },
        el('button', { textContent: 'Sell 1', disabled: held < 1, onclick: () => send({ type: 'sell', commodity: id, tonnes: 1 }) }),
        el('button', { textContent: 'Sell all', disabled: held < 1, onclick: () => send({ type: 'sell', commodity: id, tonnes: held }) })),
    );
  }
  const board = boardStories(s, stories);
  return el('section', { className: 'panel' },
    el('h2', {}, station.name),
    el('div', { className: 'row' }, station.description),
    market,
    ...(board.length ? [el('h2', {}, 'Mission board')] : []),
    ...board.map((story) => el('div', { className: 'mission' },
      el('strong', {}, story.title),
      el('span', {}, story.summary),
      el('button', {
        textContent: 'Ask about it',
        onclick: () => send({ type: 'takeStory', story: story.id }),
      }))),
    el('div', { className: 'speeds' },
      el('button', { textContent: 'Undock', onclick: () => send({ type: 'undock' }) })));
}

function flightPanel(s: GameState): HTMLElement {
  const others = data!.zones.filter((z) => z.id !== s.zone);
  return el('section', { className: 'panel' },
    el('h2', {}, 'Navigation'),
    el('div', { className: 'speeds' },
      el('button', {
        textContent: 'Dock',
        onclick: () => send({ type: 'dock' }),
      }),
      ...others.map((z) => el('button', {
        textContent: `Jump to ${z.name}`,
        onclick: () => send({ type: 'jump', zone: z.id }),
      }))));
}

function gamePanel(): HTMLElement {
  const name = el('input', {
    value: saveName, maxLength: 40,
    oninput: (e: Event) => { saveName = (e.target as HTMLInputElement).value; },
  });
  return el('section', { className: 'panel' },
    el('h2', {}, 'Game'),
    el('div', { className: 'saves' }, name,
      el('button', { textContent: 'Save', onclick: () => send({ type: 'save', slot: saveName.trim() }) })),
    el('div', { className: 'slot-list' },
      ...saveSlots.map((slot) => el('button', { textContent: `Load ${slot}`, onclick: () => send({ type: 'load', slot }) })),
      el('button', {
        textContent: 'New game',
        onclick: () => { picking = true; panelsDirty = true; render(); },
      })));
}

function render(): void {
  if (!state || !situation || !data) {
    hud.hidden = false;
    hud.replaceChildren('Connecting to the game backend…');
    app.replaceChildren();
    comms.hidden = startScreen.hidden = true;
    return;
  }
  const inGame = state.started && !picking;
  hud.hidden = !inGame;
  app.hidden = !inGame;
  renderHud(state, situation);

  // Keep focus and caret in a text field across redraws.
  const active = document.activeElement;
  if (active instanceof HTMLInputElement && app.contains(active)) return;
  if (!panelsDirty) return;
  panelsDirty = false;
  renderStart(state);
  renderComms(state);
  if (!inGame) {
    comms.hidden = true;
    return;
  }
  app.replaceChildren(
    shipPanel(state),
    ...missionsPanel(state),
    state.docked ? stationPanel(state) : flightPanel(state),
    gamePanel(),
  );
}

render();
connect();
