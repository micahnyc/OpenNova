// Free Star Trader UI: renders backend state and sends player intents. No game rules here.

import {
  type Controls,
  type GameData,
  GameSocketPath,
  type GameState,
  type Intent,
  type ServerMessage,
  type Situation,
} from '@freestartrader/shared';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;
const hud = document.createElement('section');
hud.id = 'hud';
hud.className = 'panel';
const toast = document.createElement('div');
toast.id = 'toast';
document.body.append(hud, toast);

let socket: WebSocket | null = null;
let data: GameData | null = null;
let state: GameState | null = null;
let situation: Situation | null = null;
let engineConnected = false;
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
    case 'state': {
      const before = state;
      state = message.state;
      situation = message.situation;
      engineConnected = message.engineConnected;
      // Redraw the side panels only when something they show changed.
      if (!before || before.docked !== state.docked || before.zone !== state.zone
        || before.credits !== state.credits
        || JSON.stringify(before.cargo) !== JSON.stringify(state.cargo)) {
        panelsDirty = true;
      }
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
  const control = keyCodeMap[e.keyCode] ?? codeMap[e.code];
  if (!control) return;
  e.preventDefault();
  if (controls[control] === down) return;
  controls[control] = down;
  send({ type: 'controls', controls: { ...controls } });
}
window.addEventListener('keydown', (e) => setKey(e, true));
window.addEventListener('keyup', (e) => setKey(e, false));
window.addEventListener('blur', () => {
  for (const k of Object.keys(controls) as (keyof Controls)[]) controls[k] = false;
  send({ type: 'controls', controls: { ...controls } });
});

// ---- Rendering ----

let toastTimer: number | undefined;
function showToast(text: string, error = false): void {
  toast.textContent = text;
  toast.className = `show${error ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toast.className = ''; }, 3000);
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
const cargoUsed = (s: GameState) => Object.values(s.cargo).reduce((a, b) => a + b, 0);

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
    el('span', {}, el('span', { className: `dot${engineConnected ? ' on' : ''}` }),
      engineConnected ? 'OpenSpace' : 'No engine'),
    el('span', { className: 'value' }, new Date(s.time).toISOString().slice(0, 16).replace('T', ' '))));
  hud.replaceChildren(...children);
}

function shipPanel(s: GameState): HTMLElement {
  const capacity = data?.ship.cargoCapacity ?? 0;
  const cargo = Object.entries(s.cargo).map(([id, t]) =>
    row(data?.commodities.find((c) => c.id === id)?.name ?? id, `${t} t`));
  return el('section', { className: 'panel' },
    el('h2', {}, data?.ship.name ?? 'Ship'),
    row('Credits', Math.floor(s.credits).toLocaleString()),
    row('Cargo', `${cargoUsed(s)} / ${capacity} t`),
    ...cargo);
}

function stationPanel(s: GameState): HTMLElement {
  const station = data!.stations.find((st) => st.id === s.docked)!;
  const market = el('div', { className: 'market' });
  for (const [id, price] of Object.entries(station.market)) {
    const name = data!.commodities.find((c) => c.id === id)?.name ?? id;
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
  return el('section', { className: 'panel' },
    el('h2', {}, station.name),
    el('div', { className: 'row' }, station.description),
    market,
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
      el('button', { textContent: 'New game', onclick: () => send({ type: 'newGame' }) })));
}

function render(): void {
  if (!state || !situation || !data) {
    hud.replaceChildren('Connecting to the game backend…');
    app.replaceChildren();
    return;
  }
  renderHud(state, situation);

  // Keep focus and caret in a text field across redraws.
  const active = document.activeElement;
  if (active instanceof HTMLInputElement && app.contains(active)) return;
  if (!panelsDirty) return;
  panelsDirty = false;
  app.replaceChildren(
    shipPanel(state),
    state.docked ? stationPanel(state) : flightPanel(state),
    gamePanel(),
  );
}

render();
connect();
