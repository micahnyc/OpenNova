// Free Star Trader UI: renders backend state and sends player intents. No game rules here.

import {
  boardStories,
  ChaseFraming,
  cargoUsed,
  choiceBlocked,
  type Controls,
  describeGoal,
  type DisplaySettings,
  findStep,
  findStory,
  type GalaxyView,
  generatedZone,
  type HudPanel,
  HudPanels,
  type MapView,
  type GameData,
  GameSocketPath,
  type GameState,
  type Intent,
  JumpFlashSeconds,
  type JumpProgress,
  type MessageStep,
  nameOf,
  priceFor,
  raceById,
  type ServerMessage,
  shipFor,
  type Situation,
  type Story,
  systemOfZone,
} from '@freestartrader/shared';
import type { Preview } from './preview.js';
import { uiImage } from './images.js';
import { prologueParagraphs } from './prologue.js';
import './style.css';

/**
 * Set when this page is one panel on the HUD (?panel=<name>), which OpenSpace draws over
 * the view (see the backend's hud.ts). It only shows: no keys, and it sends nothing.
 */
const hudPanel = ((): HudPanel | null => {
  const params = new URLSearchParams(location.search);
  const panel = params.get('panel') as HudPanel | null;
  if (!panel || !HudPanels.includes(panel)) return null;
  document.documentElement.dataset['panel'] = panel;
  // The page is drawn at a fixed size; scale it so the panel fills it at `width` pixels.
  const width = Number(params.get('width'));
  if (width > 0) {
    const fit = () => { document.documentElement.style.zoom = String(window.innerWidth / width); };
    fit();
    window.addEventListener('resize', fit);
  }
  return panel;
})();

const app = document.querySelector<HTMLElement>('#app')!;
/** Where and when along the bottom, and the flight instruments while undocked. */
const helm = document.createElement('section');
helm.id = 'helm';
helm.className = 'panel';
helm.dataset['hud'] = 'helm';
helm.hidden = true;
/**
 * What the helm shows, redrawn on every update. Its HUD button stays outside it, so a
 * click isn't lost to a redraw.
 */
const helmBody = document.createElement('div');
helmBody.className = 'helm-body';
const helmHud = document.createElement('div');
helm.append(helmHud, helmBody);
const toasts = document.createElement('div');
toasts.id = 'toasts';
/** Messages from stories, over the ship view. */
const comms = document.createElement('section');
comms.id = 'comms';
comms.dataset['hud'] = 'comms';
/** The race picker, and the Credits screen. */
const startScreen = document.createElement('section');
startScreen.id = 'start';
/** Bottom right: a gear button that opens the Game panel (saves, new game, credits). */
const settings = document.createElement('div');
settings.id = 'settings';
/** The white flash of a jump to another star system. */
const flash = document.createElement('div');
flash.id = 'flash';
document.body.append(helm, comms, startScreen, settings, toasts, flash);

// preview.html asks for a 3D view of its own; inside OpenSpace the page stays clear.
let preview: Preview | null = null;
if (document.documentElement.dataset['preview'] !== undefined) {
  import('./preview.js')
    .then((m) => {
      preview = new m.Preview(document.body);
      preview.setOverhead(overhead);
    })
    .catch((e: Error) => showToast(`No 3D preview: ${e.message}`, true));
}

let socket: WebSocket | null = null;
let data: GameData | null = null;
let state: GameState | null = null;
let situation: Situation | null = null;
let stories: Story[] = [];
let engineConnected = false;
let jumping: JumpProgress | null = null;
/** The map showing beside the ship (in OpenSpace). */
let mapView: MapView = 'off';
/** The systems around the ship and the one picked on the map. */
let galaxy: GalaxyView | null = null;
/** The player asked for a new game and is picking a race again. */
let picking = false;
type StartView = 'menu' | 'prologue' | 'races' | 'load' | 'options';
/** The title-screen subview; the race picker is reached through New Game. */
let startView: StartView = 'menu';
/** Where to return when backing out of race selection. */
let pickerReturnTo: 'menu' | 'game' | 'prologue' = 'menu';
/** The Credits screen is open, over the start screen or the game. */
let showingCredits = false;
let saveSlots: string[] = [];
let saveName = 'pilot';
/** Set when the side panels need redrawing; the HUD redraws on every update. */
let panelsDirty = true;
let settingsOpen = false;
/** The Game panel's Quit was pressed once; pressing it again quits. */
let confirmingQuit = false;
/** How the game is shown: the UI in a window of its own, and what's on the HUD. */
let display: DisplaySettings | null = null;

function send(intent: Intent): void {
  if (hudPanel) return;
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(intent));
}

function connect(): void {
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${scheme}://${location.host}${GameSocketPath}`);
  socket = ws;
  ws.addEventListener('open', () => {
    if (hudPanel) return;
    send({ type: 'listSaves' });
    // The game keeps the view across reloads of this page; say which one this page shows.
    send({ type: 'cameraView', overhead });
  });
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
      if (engineConnected !== message.engineConnected) panelsDirty = true;
      engineConnected = message.engineConnected;
      if (jumping?.phase !== message.jump?.phase) {
        panelsDirty = true;
        if (message.jump?.phase === 'flight' && message.jump.system) startFlash(message.jump.length);
      }
      jumping = message.jump;
      if (mapView !== message.map) panelsDirty = true;
      mapView = message.map;
      // Redraw the panels only when something they show changed: all but the motion.
      const shown = (s: GameState) => JSON.stringify({ ...s, time: null, ship: null });
      if (!before || shown(before) !== shown(state)) panelsDirty = true;
      if (data) preview?.update(data, state, message.clock.paused, jumping);
      break;
    }
    case 'galaxy':
      galaxy = message.galaxy;
      panelsDirty = true;
      break;
    case 'saves':
      saveSlots = message.slots;
      panelsDirty = true;
      break;
    case 'display':
      display = message.display;
      document.documentElement.classList.toggle(
        'computer', display.separateComputer && !hudPanel);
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
/** V switches the camera between behind the ship and overhead. */
const ViewKeyCode = 86;
let overhead = ChaseFraming.startOverhead;
/** M shows the system map, then the galaxy map, then neither. */
const MapKeyCode = 77;
const NextMap: Record<MapView, MapView> = { off: 'system', system: 'galaxy', galaxy: 'off' };
/** With a map showing, [ and ] pick the previous and next place on it, J jumps there. */
const PrevKeyCode = 219;
const NextKeyCode = 221;
const JumpKeyCode = 74;

/** The places to pick on the map showing, and the one picked. */
function pickable(): { ids: string[]; picked: string | null } {
  if (!galaxy) return { ids: [], picked: null };
  return mapView === 'galaxy'
    ? { ids: galaxy.inRange.map((x) => x.id), picked: galaxy.selected }
    : { ids: galaxy.zones.map((z) => z.id).filter((id) => id !== state?.zone), picked: galaxy.selectedZone };
}

function pick(id: string | null): void {
  send(mapView === 'galaxy' ? { type: 'selectSystem', system: id } : { type: 'selectZone', zone: id });
}

/** Picks the place `step` along the map's list from the one picked. */
function pickStep(step: number): void {
  const { ids, picked } = pickable();
  if (!ids.length) return;
  const at = ids.indexOf(picked ?? '');
  pick(ids[at < 0 ? (step > 0 ? 0 : ids.length - 1) : (at + step + ids.length) % ids.length]!);
}

function jumpToPicked(): void {
  const { picked } = pickable();
  if (!picked) return;
  send(mapView === 'galaxy' ? { type: 'jumpSystem', system: picked } : { type: 'jump', zone: picked });
}

function setKey(e: KeyboardEvent, down: boolean): void {
  if (e.target instanceof HTMLInputElement) return;
  if (down && !e.repeat && e.key === 'Escape' && !startScreen.hidden) {
    e.preventDefault();
    if (showingCredits) openCredits(false);
    else if (startView !== 'menu') backToStartMenu();
    return;
  }
  if (e.keyCode === MapKeyCode || e.code === 'KeyM') {
    // The map is drawn in OpenSpace's scene; the browser preview has none yet.
    if (down && !e.repeat && state?.started && engineConnected) {
      send({ type: 'map', map: NextMap[mapView] });
    }
    return;
  }
  if (mapView !== 'off' && engineConnected) {
    const step = e.keyCode === PrevKeyCode || e.code === 'BracketLeft' || e.key === '[' ? -1
      : e.keyCode === NextKeyCode || e.code === 'BracketRight' || e.key === ']' ? 1 : 0;
    if (step) {
      if (down) pickStep(step);
      return;
    }
    if (e.keyCode === JumpKeyCode || e.code === 'KeyJ') {
      if (down && !e.repeat) jumpToPicked();
      return;
    }
  }
  if (e.keyCode === ViewKeyCode || e.code === 'KeyV') {
    if (down && !e.repeat) {
      overhead = !overhead;
      send({ type: 'cameraView', overhead });
      preview?.setOverhead(overhead);
    }
    return;
  }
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
if (!hudPanel) {
  window.addEventListener('keydown', (e) => setKey(e, true));
  window.addEventListener('keyup', (e) => setKey(e, false));
  window.addEventListener('blur', () => {
    for (const k of Object.keys(controls) as (keyof Controls)[]) controls[k] = false;
    sendControls();
  });
}

// ---- Rendering ----

/**
 * Flashes the screen white for a jump to another star system: white within
 * JumpFlashSeconds (the backend swaps systems once it is), held, then fading out over
 * the rest of the flight.
 */
function startFlash(seconds: number): void {
  if (hudPanel) return;
  const whiteBy = Math.min(1, JumpFlashSeconds / seconds);
  flash.getAnimations().forEach((a) => a.cancel());
  flash.animate([
    { opacity: 0 },
    { opacity: 1, offset: whiteBy },
    { opacity: 1, offset: Math.max(whiteBy, 0.35) },
    { opacity: 0 },
  ], { duration: seconds * 1000, easing: 'ease-in-out' });
}

function showToast(text: string, error = false): void {
  if (hudPanel) return;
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

/** A panel's heading; the span is the tab drawn behind the words. */
function heading(text: string): HTMLElement {
  return el('h2', {}, el('span', {}, text));
}

/** A row of blocks, lit up to `fraction`. Anything above zero lights at least one. */
function gauge(fraction: number, blocks: number): HTMLElement {
  const lit = fraction > 0 ? Math.max(1, Math.round(Math.min(fraction, 1) * blocks)) : 0;
  return el('div', { className: 'gauge' },
    ...Array.from({ length: blocks }, (_, i) => el('i', { className: i < lit ? 'on' : '' })));
}

function formatDistance(metres: number): string {
  return metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`;
}

const stationName = (id: string) => data?.stations.find((s) => s.id === id)?.name ?? id;
const systemName = (id: string) => (galaxy?.system.id === id ? galaxy.system.name
  : galaxy?.inRange.find((x) => x.id === id)?.name ?? id);
/** A zone's name: in the ship's system, or in game.json, or deep space in another system. */
function zoneName(id: string): string {
  const named = galaxy?.zones.find((z) => z.id === id)?.name ?? data?.zones.find((z) => z.id === id)?.name;
  if (named) return named;
  const made = generatedZone(id);
  return made && made.planet === null ? `Deep space, ${systemName(made.system)}` : id;
}

/** Angle from the ship's nose to the nearest station, in degrees; 0 is straight ahead. */
function bearingToNearest(s: GameState, sit: Situation): number | null {
  const station = sit.nearest && data?.stations.find((st) => st.id === sit.nearest!.station);
  if (!station) return null;
  const toStation = Math.atan2(station.position[1] - s.ship.y, station.position[0] - s.ship.x);
  return ((toStation - s.ship.heading) * 180) / Math.PI;
}

function renderHelm(s: GameState, sit: Situation): void {
  // Both sit at the bottom of the screen, and a message needs answering first.
  helm.hidden = !comms.hidden;
  if (helm.hidden) return;
  helm.classList.toggle('docked', s.docked !== null);
  const where = el('div', { className: 'where' },
    el('span', { className: 'label' }, zoneName(s.zone)),
    ...(s.docked ? [el('span', {}, `Docked at ${stationName(s.docked)}`)] : []),
    el('span', { className: 'value' }, new Date(s.time).toISOString().slice(0, 16).replace('T', ' ')));
  if (s.docked) {
    helmBody.replaceChildren(where);
    return;
  }
  if (jumping) {
    const done = jumping.length > 0 ? 1 - jumping.left / jumping.length : 1;
    helmBody.replaceChildren(where, el('div', { className: 'jump' },
      el('div', { className: 'label' }, jumping.phase === 'spool'
        ? `Jump drive charging: ${zoneName(jumping.to)}`
        : `In transit to ${zoneName(jumping.to)}`),
      gauge(done, 30)));
    return;
  }
  const near = sit.nearest;
  const dial = el('div');
  // Up is straight ahead; a positive bearing is to the left.
  dial.innerHTML = `<svg viewBox="-58 -58 116 116">
    <circle class="dial-ring" r="54"/><circle class="dial-ticks" r="46"/>
    <path class="dial-ship" d="M0-13L10 11L0 5L-10 11Z"/>
    ${near ? `<path class="dial-mark${sit.dockable ? ' dockable' : ''}" d="M0-50L8-32L0-36L-8-32Z"
      transform="rotate(${-(bearingToNearest(s, sit) ?? 0)})"/>` : ''}</svg>`;
  helmBody.replaceChildren(
    where,
    el('div', {},
      el('div', { className: 'label' }, 'Speed'),
      el('div', { className: 'reading' }, Math.round(sit.speed).toLocaleString('en'), el('small', {}, ' m/s')),
      gauge(sit.speed / shipFor(data!, s.race).maxSpeed, 20)),
    dial,
    el('div', { className: 'target' },
      ...(near ? [
        el('div', { className: 'label' }, stationName(near.station)),
        el('div', { className: 'reading' }, formatDistance(near.distance)),
        el('div', { className: sit.dockable ? 'dockable' : 'price' },
          sit.dockable ? 'Clear to dock' : 'Out of docking range'),
      ] : [el('div', { className: 'label' }, 'No station near')])),
    el('div', { className: 'keys' },
      el('kbd', {}, 'W'), ' thrust  ', el('kbd', {}, 'A'), ' ', el('kbd', {}, 'D'), ' turn  ',
      el('kbd', {}, 'S'), ' brake  ', el('kbd', {}, 'V'), ' view  ',
      ...(engineConnected ? [el('kbd', {}, 'M'), ' map  '] : []),
      ...(mapView !== 'off' && engineConnected
        ? [el('kbd', {}, '['), el('kbd', {}, ']'), ' pick  ', el('kbd', {}, 'J'), ' jump']
        : ['drag/wheel camera'])));
}

function shipPanel(s: GameState): HTMLElement {
  const d = data!;
  const race = raceById(d, s.race);
  const capacity = shipFor(d, s.race).cargoCapacity;
  const standing = Object.entries(s.reputation).filter(([, n]) => n !== 0);
  return hudSection('ship',
    heading(d.ship.name),
    ...(race ? [row('Race', race.name)] : []),
    row('Credits', Math.floor(s.credits).toLocaleString()),
    row('Cargo', `${cargoUsed(s)} / ${capacity} t`),
    gauge(cargoUsed(s) / capacity, 20),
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
    ? [hudSection('missions', heading('Missions'), ...items)] : [];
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
    ...hudToggle('comms'),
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

function openCredits(open: boolean): void {
  showingCredits = open;
  panelsDirty = true;
  render();
}

function renderCredits(): void {
  const credits = data!.credits ?? [];
  startScreen.append(
    el('h1', {}, 'Credits'),
    el('p', {}, 'Free Star Trader is open source, made by the OpenNova contributors. '
      + 'Its code is MIT licensed.'),
    ...(credits.length ? [el('p', {}, 'Models by other artists:')] : []),
    el('ul', { className: 'credits' }, ...credits.map((c) => el('li', {},
      c.attribution,
      ...(c.source ? [' ', el('a', { href: c.source, target: '_blank', rel: 'noopener', textContent: 'Source' })] : []),
      ...(c.licenseUrl ? [' · ', el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener', textContent: 'Licence' })] : []),
    ))),
    el('div', { className: 'stack' },
      el('button', { textContent: 'Back', onclick: () => openCredits(false) })));
}

function backToStartMenu(): void {
  picking = false;
  if (startView === 'prologue') {
    // Back from the opening story returns to the title menu.
    pickerReturnTo = 'menu';
    startView = 'menu';
  } else if (pickerReturnTo === 'game' && state?.started) {
    // The in-game race picker returns to the running game.
  } else if (pickerReturnTo === 'prologue') {
    startView = 'prologue';
  } else {
    startView = 'menu';
  }
  panelsDirty = true;
  render();
}

function renderStart(s: GameState): void {
  startScreen.hidden = s.started && !picking && !showingCredits;
  startScreen.replaceChildren();
  if (startScreen.hidden) return;
  if (showingCredits) {
    renderCredits();
    return;
  }

  const backButton = () => el('button', {
    className: 'menu-back',
    textContent: 'Back',
    onclick: backToStartMenu,
  });
  const creditsButton = () => el('button', {
    className: 'menu-link',
    textContent: 'Credits',
    onclick: () => openCredits(true),
  });

  if (startView === 'prologue') {
    startScreen.append(
      el('div', { className: 'start-content prologue' },
        el('div', { className: 'prologue-art' }, uiImage('prologue.webp', 'A small ship flying toward a purple nebula')),
        el('div', { className: 'menu-kicker' }, 'FREE STAR TRADER // THE KNOWN REACH'),
        el('h1', {}, 'A Galaxy Held Together by Trade'),
        ...prologueParagraphs.map((paragraph) => el('p', { className: 'prologue-paragraph' }, paragraph)),
        el('div', { className: 'menu-footer' },
          backButton(),
          el('button', {
            className: 'menu-button primary prologue-continue',
            textContent: 'Continue',
            onclick: () => { startView = 'races'; panelsDirty = true; render(); },
          }),
          creditsButton())));
    return;
  }

  if (startView === 'races') {
    startScreen.append(
      el('div', { className: 'start-content race-select' },
        el('div', { className: 'menu-kicker' }, 'NEW FLIGHT // PILOT REGISTRATION'),
        el('h1', {}, 'Choose Your Race'),
        el('p', {}, 'Everyone starts with the same ship at Meridian Station.'),
        el('div', { className: 'races' }, ...data!.races.map((r) => el('button', {
          className: 'race',
          onclick: () => {
            picking = false;
            startView = 'menu';
            panelsDirty = true;
            send({ type: 'newGame', race: r.id });
          },
        },
        el('span', { className: 'price' }, r.playstyle),
        el('strong', {}, r.name),
        el('span', {}, r.description),
        el('span', { className: 'good' }, `+ ${r.bonus}`),
        el('span', { className: 'bad' }, `− ${r.weakness}`)))),
        el('div', { className: 'menu-footer' }, backButton(), creditsButton())));
    return;
  }

  if (startView === 'load') {
    startScreen.append(
      el('div', { className: 'start-content menu-panel' },
        el('div', { className: 'menu-kicker' }, 'FLIGHT ARCHIVE'),
        el('h1', {}, 'Load Game'),
        el('p', { className: 'menu-description' }, 'Select a saved flight to continue.'),
        ...(saveSlots.length
          ? [el('div', { className: 'menu-save-list' }, ...saveSlots.map((slot) => el('button', {
            className: 'menu-save',
            textContent: slot,
            onclick: () => { picking = false; send({ type: 'load', slot }); },
          })))]
          : [el('p', { className: 'menu-empty' }, 'No saved games found.')]),
        el('div', { className: 'menu-footer' }, backButton(), creditsButton())));
    return;
  }

  if (startView === 'options') {
    startScreen.append(
      el('div', { className: 'start-content menu-panel' },
        el('div', { className: 'menu-kicker' }, 'SYSTEM CONFIGURATION'),
        el('h1', {}, 'Options'),
        el('div', { className: 'menu-options' }, ...displayOptions(false)),
        el('div', { className: 'menu-footer' }, backButton(), creditsButton())));
    return;
  }

  startScreen.append(
    el('div', { className: 'start-content menu-panel' },
      el('div', { className: 'menu-kicker' }, 'OPENNOVA // INDEPENDENT SPACE SIMULATION'),
      el('h1', {}, 'Free Star Trader'),
      el('p', { className: 'menu-description' }, 'Trade among the stars. Make your fortune. Find your place in the galaxy.'),
      el('nav', { className: 'menu-actions', ariaLabel: 'Main menu' },
        el('button', {
          className: 'menu-button primary',
          textContent: 'New Game',
          onclick: () => {
            pickerReturnTo = 'prologue';
            picking = false;
            startView = 'prologue';
            panelsDirty = true;
            render();
          },
        }),
        el('button', {
          className: 'menu-button',
          textContent: 'Load Game',
          onclick: () => { startView = 'load'; panelsDirty = true; render(); },
        }),
        el('button', {
          className: 'menu-button',
          textContent: 'Options',
          onclick: () => { startView = 'options'; panelsDirty = true; render(); },
        }),
        el('button', {
          className: 'menu-button quit',
          textContent: 'Quit Game',
          title: 'Shut down OpenSpace.',
          onclick: () => {
            // The backend asks OpenSpace to close. The browser preview has no OpenSpace.
            if (engineConnected) send({ type: 'quit' });
            else showToast('Quit Game is only available inside OpenSpace.', true);
          },
        })),
      el('div', { className: 'menu-footer' },
        creditsButton(),
        el('span', { className: 'menu-meta' }, 'A FREE STAR TRADER // OPENNOVA PROJECT'))));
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
        el('span', { className: 'price' }, `Buy ${price.buy} · sell ${price.sell} cr/t · have ${held} t`)),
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
    heading(station.name),
    el('div', { className: 'row' }, station.description),
    market,
    ...(board.length ? [heading('Mission board')] : []),
    ...board.map((story) => el('div', { className: 'mission' },
      el('strong', {}, story.title),
      el('span', {}, story.summary),
      el('button', {
        textContent: 'Ask about it',
        onclick: () => send({ type: 'takeStory', story: story.id }),
      }))),
    el('div', { className: 'actions' },
      el('button', { textContent: 'Undock', onclick: () => send({ type: 'undock' }) })));
}

function flightPanel(s: GameState): HTMLElement {
  const here = systemOfZone(data!, s.zone);
  // With OpenSpace, jumps in the system are on the system map; the browser preview has
  // no maps, so it gets buttons for the zones in game.json.
  const others = engineConnected ? []
    : data!.zones.filter((z) => z.id !== s.zone && systemOfZone(data!, z.id) === here);
  return el('section', { className: 'panel' },
    heading('Navigation'),
    el('div', { className: 'actions' },
      el('button', {
        textContent: 'Dock',
        disabled: jumping !== null,
        onclick: () => send({ type: 'dock' }),
      }),
      ...others.map((z) => el('button', {
        textContent: `Jump to ${z.name}`,
        disabled: jumping !== null,
        onclick: () => send({ type: 'jump', zone: z.id }),
      })),
      ...(engineConnected ? [el('button', {
        textContent: { off: 'System map', system: 'Galaxy map', galaxy: 'Close map' }[mapView],
        onclick: () => send({ type: 'map', map: NextMap[mapView] }),
      })] : [])),
    ...(engineConnected && galaxy && mapView === 'galaxy' ? starList(galaxy) : []),
    ...(engineConnected && galaxy && mapView === 'system' ? zoneList(galaxy, s) : []));
}

/** With the system map showing: the places in the system, to pick one and jump there. */
function zoneList(g: GalaxyView, s: GameState): HTMLElement[] {
  const picked = g.zones.find((z) => z.id === g.selectedZone);
  return [
    heading(`${g.system.name} system`),
    el('div', { className: 'star-list' },
      ...g.zones.map((z) => el('button', {
        className: z.id === g.selectedZone ? 'star picked' : 'star',
        disabled: jumping !== null || z.id === s.zone,
        onclick: () => send({ type: 'selectZone', zone: z.id === g.selectedZone ? null : z.id }),
      }, el('span', {}, z.name), el('span', { className: 'value' }, z.id === s.zone ? 'Here' : '')))),
    ...(picked ? [el('div', { className: 'actions' }, el('button', {
      textContent: `Jump to ${picked.name}`,
      disabled: jumping !== null,
      onclick: () => send({ type: 'jump', zone: picked.id }),
    }))] : []),
  ];
}

/** With the galaxy map open: the systems in jump range, to pick one and jump there. */
function starList(g: GalaxyView): HTMLElement[] {
  const picked = g.inRange.find((x) => x.id === g.selected);
  const describe = (x: GalaxyView['inRange'][number]) => [
    x.spectralType, `${x.planets} known planet${x.planets === 1 ? '' : 's'}`,
  ].filter(Boolean).join(', ');
  return [
    heading(`Stars within ${g.jumpRange} ly of ${g.system.name}`),
    ...(g.inRange.length ? [] : [el('div', { className: 'row' }, 'None in jump range')]),
    el('div', { className: 'star-list' },
      ...g.inRange.map((x) => el('button', {
        className: x.id === g.selected ? 'star picked' : 'star',
        disabled: jumping !== null,
        title: describe(x),
        onclick: () => send({ type: 'selectSystem', system: x.id === g.selected ? null : x.id }),
      }, el('span', {}, x.name), el('span', { className: 'value' }, `${x.distance.toFixed(1)} ly`)))),
    ...(picked ? [
      el('div', { className: 'row' }, describe(picked)),
      el('div', { className: 'actions' }, el('button', {
        textContent: `Jump to ${picked.name}`,
        disabled: jumping !== null,
        onclick: () => send({ type: 'jumpSystem', system: picked.id }),
      })),
    ] : []),
  ];
}

/**
 * The button in a panel's corner that puts it on the HUD, or takes it off. Only when the
 * UI has a window of its own, the ship's computer: otherwise it's over the view already.
 */
function hudToggle(panel: HudPanel): HTMLElement[] {
  if (hudPanel || !display?.separateComputer) return [];
  const shown = display.hudPanels.includes(panel);
  return [el('button', {
    className: `hud-toggle${shown ? ' on' : ''}`,
    textContent: 'HUD',
    title: shown ? 'Take this off the HUD in the view' : 'Show this on the HUD in the view',
    ariaPressed: String(shown),
    onclick: () => send({ type: 'hudPanel', panel, shown: !shown }),
  })];
}

/**
 * The display options: the window layout to start with next time, and the station
 * markers. Only with OpenSpace: the browser preview has neither. `compact` for the narrow
 * Game panel, which shows the layouts' descriptions only on hover.
 */
function displayOptions(compact: boolean): HTMLElement[] {
  if (!display || !engineConnected) {
    return [el('p', { className: 'menu-empty' }, 'Display options are only available in OpenSpace.')];
  }
  const d = display;
  return [
    el('div', { className: 'option-label' }, 'Windows'),
    el('div', { className: `layout-list${compact ? ' compact' : ''}` }, ...d.layouts.map((l) => el('button', {
      className: `layout${l.id === d.chosenLayout ? ' picked' : ''}`,
      title: l.description,
      ariaPressed: String(l.id === d.chosenLayout),
      onclick: () => send({ type: 'windowLayout', layout: l.id }),
    }, el('strong', {}, l.name), ...(compact ? [] : [el('span', {}, l.description)])))),
    ...(d.chosenLayout !== d.runningLayout
      ? [el('p', { className: 'restart-note' }, 'Restart Free Star Trader to use this layout.')]
      : []),
    el('div', { className: 'row' },
      el('span', {}, 'Station markers in view'),
      el('button', {
        textContent: d.markersInView ? 'On' : 'Off',
        ariaPressed: String(d.markersInView),
        onclick: () => send({ type: 'markersInView', shown: !d.markersInView }),
      })),
  ];
}

/** A side panel that can go on the HUD, with its HUD button. */
function hudSection(panel: HudPanel, ...children: (Node | string)[]): HTMLElement {
  const section = el('section', { className: 'panel' }, ...hudToggle(panel), ...children);
  section.dataset['hud'] = panel;
  return section;
}

/** A gear outline: eight teeth around a ring. */
function gearPath(): string {
  const points: string[] = [];
  for (let i = 0; i < 8; i++) {
    for (const [r, a] of [[7.5, -0.42], [10.5, -0.22], [10.5, 0.22], [7.5, 0.42]] as const) {
      const t = (i * Math.PI) / 4 + a;
      points.push(`${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`);
    }
  }
  return `M${points.join('L')}Z`;
}

function gamePanel(): HTMLElement {
  const name = el('input', {
    value: saveName, maxLength: 40,
    oninput: (e: Event) => { saveName = (e.target as HTMLInputElement).value; },
  });
  return el('section', { className: 'panel' },
    heading('Game'),
    row('View', preview ? 'Browser preview'
      : el('span', {}, el('span', { className: `dot${engineConnected ? ' on' : ''}` }),
        engineConnected ? 'OpenSpace' : 'No engine')),
    ...displayOptions(true),
    el('div', { className: 'saves' }, name,
      el('button', { textContent: 'Save', onclick: () => send({ type: 'save', slot: saveName.trim() }) })),
    el('div', { className: 'slot-list' },
      ...saveSlots.map((slot) => el('button', { textContent: `Load ${slot}`, onclick: () => send({ type: 'load', slot }) })),
      el('button', {
        textContent: 'New game',
        onclick: () => {
          pickerReturnTo = 'game';
          startView = 'races';
          picking = true;
          panelsDirty = true;
          render();
        },
      }),
      el('button', { textContent: 'Credits', onclick: () => openCredits(true) }),
      el('button', {
        className: confirmingQuit ? 'quit confirming' : 'quit',
        textContent: confirmingQuit ? 'Quit without saving?' : 'Quit game',
        title: 'Close the game. Save first to keep your progress.',
        onclick: () => {
          if (!engineConnected) {
            showToast('Quit Game is only available inside OpenSpace.', true);
          }
          else if (confirmingQuit) send({ type: 'quit' });
          else {
            confirmingQuit = true;
            panelsDirty = true;
            render();
          }
        },
      })));
}

function render(): void {
  renderGame();
  if (hudPanel) showOnly(hudPanel);
}

/** A HUD page: hides all but its panel. */
function showOnly(panel: HudPanel): void {
  for (const node of [startScreen, settings, toasts, flash]) node.hidden = true;
  if (panel !== 'helm') helm.hidden = true;
  if (panel !== 'comms') comms.hidden = true;
  for (const node of app.children) {
    (node as HTMLElement).hidden = (node as HTMLElement).dataset['hud'] !== panel;
  }
}

function renderGame(): void {
  if (!state || !situation || !data) {
    app.hidden = false;
    app.replaceChildren(el('section', { className: 'panel' }, 'Connecting to the game backend…'));
    helm.hidden = comms.hidden = startScreen.hidden = true;
    return;
  }
  const inGame = state.started && !picking;
  app.hidden = !inGame;
  settings.hidden = !inGame;
  if (panelsDirty) {
    renderStart(state);
    renderComms(state);
    if (!inGame) comms.hidden = true;
    // Not in renderHelm: a button replaced on every update loses clicks.
    helmHud.replaceChildren(...hudToggle('helm'));
  }
  if (inGame) renderHelm(state, situation);
  else helm.hidden = true;

  // Keep focus and caret in a text field across redraws.
  const active = document.activeElement;
  if (active instanceof HTMLInputElement && app.contains(active)) return;
  if (!panelsDirty) return;
  panelsDirty = false;
  if (!inGame) return;
  app.replaceChildren(
    shipPanel(state),
    ...missionsPanel(state),
    state.docked ? stationPanel(state) : flightPanel(state),
  );
  settings.replaceChildren(
    ...(settingsOpen ? [gamePanel()] : []),
    el('button', {
      className: `gear${settingsOpen ? ' open' : ''}`,
      title: settingsOpen ? 'Close the game menu' : 'Game menu: save, load, new game, credits',
      ariaLabel: 'Game menu',
      innerHTML: `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${gearPath()}"/><circle r="3.4"/></svg>`,
      onclick: () => {
        settingsOpen = !settingsOpen;
        confirmingQuit = false;
        panelsDirty = true;
        render();
      },
    }));
}

render();
connect();
