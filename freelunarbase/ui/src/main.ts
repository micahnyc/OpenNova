// OpenNova UI: renders backend state and sends player intents. No game rules here.

import {
  type ClockStatus,
  GameSocketPath,
  type GameState,
  SpeedSteps,
  type Intent,
  type ModuleType,
  type ServerMessage,
} from '@freelunarbase/shared';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;
const toast = document.createElement('div');
toast.id = 'toast';
document.body.append(toast);

let socket: WebSocket | null = null;
let catalog: ModuleType[] = [];
let state: GameState | null = null;
let clock: ClockStatus = { deltaTime: 0, paused: true, source: 'local' };
let engineConnected = false;
let saveSlots: string[] = [];
// Default site: near the Apollo 11 landing site.
let lat = 0.674;
let lon = 23.473;
let saveName = 'base';

const StatusText: Record<GameState['status'], string> = {
  'ok': 'All systems nominal',
  'power-shortage': 'Power shortage',
  'low-air': 'Air running low',
  'failed': 'Base lost',
};

function send(intent: Intent): void {
  socket?.send(JSON.stringify(intent));
}

function connect(): void {
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${GameSocketPath}`);
  socket = ws;
  ws.addEventListener('open', () => send({ type: 'listSaves' }));
  ws.addEventListener('message', (e) => handle(JSON.parse(e.data) as ServerMessage));
  ws.addEventListener('close', () => {
    socket = null;
    state = null;
    render();
    setTimeout(connect, 2000);
  });
}

function handle(message: ServerMessage): void {
  switch (message.type) {
    case 'catalog':
      catalog = message.modules;
      break;
    case 'state':
      state = message.state;
      clock = message.clock;
      engineConnected = message.engineConnected;
      break;
    case 'saves':
      saveSlots = message.slots;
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

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
}

function speedLabel(c: ClockStatus): string {
  if (c.paused) return 'Paused';
  const step = SpeedSteps.find((s) => s.secondsPerSecond === c.deltaTime);
  if (step) return step.label;
  if (c.deltaTime === 1) return 'Real time';
  return `${Math.round(c.deltaTime / 60)} min/s`;
}

function clockControls(): HTMLElement {
  const pause = el('button', {
    textContent: clock.paused ? 'Resume' : 'Pause',
    onclick: () => send({ type: 'setPaused', paused: !clock.paused }),
  });
  const speeds = SpeedSteps.map((s) => el('button', {
    textContent: s.label,
    className: !clock.paused && clock.deltaTime === s.secondsPerSecond ? 'active' : '',
    onclick: () => send({ type: 'setSpeed', secondsPerSecond: s.secondsPerSecond }),
  }));
  return el('div', { className: 'speeds' }, pause, ...speeds);
}

function statusPanel(s: GameState): HTMLElement {
  const airBar = el('div', { className: 'bar' }, el('div'));
  (airBar.firstChild as HTMLElement).style.width = `${(s.air / s.airCapacity) * 100}%`;
  const engine = el('span', {}, el('span', { className: `dot${engineConnected ? ' on' : ''}` }),
    engineConnected ? 'OpenSpace clock' : 'Local clock');
  return el('section', { className: 'panel' },
    el('h2', {}, 'Lunar base'),
    el('div', { className: `row status-${s.status}` }, StatusText[s.status]),
    row('Credits', Math.floor(s.credits).toLocaleString()),
    row('Air', `${Math.floor(s.air)} / ${s.airCapacity}`),
    airBar,
    row('Power', `${s.powerUsed} used of ${s.powerProduced}`),
    row('Date', formatDate(s.time)),
    row('Day', String(Math.floor(s.elapsedDays) + 1)),
    el('div', { className: 'row' }, engine, el('span', { className: 'value' }, speedLabel(clock))),
    clockControls(),
  );
}

function buildPanel(s: GameState): HTMLElement {
  const coord = (label: string, value: number, set: (v: number) => void) =>
    el('label', {}, label, el('input', {
      type: 'number', step: '0.001', value: String(value),
      oninput: (e: Event) => set(Number((e.target as HTMLInputElement).value)),
    }));

  const items = catalog.map((m) => {
    const effects = [
      m.power && `${m.power > 0 ? '+' : ''}${m.power} power`,
      m.air && `${m.air > 0 ? '+' : ''}${m.air} air/day`,
      m.income && `${m.income > 0 ? '+' : ''}${m.income} cr/day`,
    ].filter(Boolean).join(', ');
    return el('div', { className: 'build', title: m.description },
      el('span', {}, m.name),
      el('small', {}, `${m.cost} cr · ${effects}`),
      el('button', {
        textContent: 'Build',
        disabled: s.credits < m.cost || s.status === 'failed',
        onclick: () => send({ type: 'placeModule', moduleType: m.id, lat, lon }),
      }),
    );
  });

  return el('section', { className: 'panel' },
    el('h2', {}, 'Build'),
    el('div', { className: 'coords' },
      coord('Latitude', lat, (v) => { lat = v; }),
      coord('Longitude', lon, (v) => { lon = v; })),
    ...items,
  );
}

function modulesPanel(s: GameState): HTMLElement {
  const names = new Map(catalog.map((m) => [m.id, m.name]));
  const list = el('ul', { className: 'modules' }, ...s.modules.map((m) =>
    el('li', {},
      el('span', { className: m.online ? '' : 'offline' },
        `${names.get(m.type) ?? m.type}${m.online ? '' : ' (offline)'}`),
      el('button', { textContent: 'Remove', onclick: () => send({ type: 'removeModule', id: m.id }) }),
    )));
  return el('section', { className: 'panel' },
    el('h2', {}, `Modules (${s.modules.length})`),
    s.modules.length ? list : el('div', { className: 'row' }, 'Nothing built yet'),
  );
}

function savesPanel(): HTMLElement {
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
      el('button', { textContent: 'New game', onclick: () => send({ type: 'newGame' }) })),
  );
}

function render(): void {
  // Keep focus and caret in a text field across re-renders from the 1 Hz tick.
  const active = document.activeElement;
  if (active instanceof HTMLInputElement && app.contains(active)) return;

  if (!state) {
    app.replaceChildren(el('section', { className: 'panel' }, 'Connecting to the game backend…'));
    return;
  }
  app.replaceChildren(statusPanel(state), buildPanel(state), modulesPanel(state), savesPanel());
}

render();
connect();
