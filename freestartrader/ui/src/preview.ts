// A stand-in for OpenSpace's 3D view, drawn with three.js, so the game can be played in
// an ordinary browser: for writing and testing stories on computers that can't run
// OpenSpace. Distances, models and flight are the game's own. The planets are plain
// painted spheres and the stars are random; the real ones come from OpenSpace.

import {
  AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color,
  DirectionalLight, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Points,
  PointsMaterial, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  arrivalPose, ChaseCamera, ChaseFraming, type Controls, type GameData, type GameState,
  type JumpProgress, type Modelled, NoControls, shipFor, type ShipMotion, stepFlight,
} from '@freestartrader/shared';

/** The backend serves models from the shared asset folder or the game's own. */
const modelUrl = (file: string): string => `models/${file.split('/').map(encodeURIComponent).join('/')}`;

/** Station model radius before scaling, metres, as the backend has it. */
const MarkerStationRadius = 60;
/** The station marker hides within this many station radii of the camera. */
const MarkerHideRadii = 2.5;
/** How far in from the screen edge the marker's arrow sits, pixels. */
const MarkerMargin = 48;
const DustCount = 1500;
const DustBox = 6000;
const StarDistance = 5e8;
/**
 * A jump's flight, as OpenSpace's camera path flies it: out from the ship until the
 * planet is small, then the next zone, and in from as far to the ship. Metres.
 */
const JumpFarDistance = 6e7;
/** How far above the flight plane the camera leaves and arrives, as a slope. */
const JumpRise = 0.6;

/** Deterministic noise, so a planet looks the same every time. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function planetTexture(body: 'earth' | 'moon'): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  const rnd = random(body === 'earth' ? 7 : 42);
  g.fillStyle = body === 'earth' ? '#123a68' : '#77746f';
  g.fillRect(0, 0, canvas.width, canvas.height);
  const blob = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fill();
  };
  if (body === 'earth') {
    for (let i = 0; i < 60; i++) {
      const x = rnd() * 2048;
      const y = 150 + rnd() * 724;
      for (let j = 0; j < 14; j++) {
        blob(x + (rnd() - 0.5) * 170, y + (rnd() - 0.5) * 110, 6 + rnd() * 30,
          rnd() < 0.6 ? '#3d5f3a' : '#7d7350');
      }
    }
    for (let i = 0; i < 900; i++) {
      blob(rnd() * 2048, rnd() * 1024, 4 + rnd() * 26, `rgba(255,255,255,${0.04 + rnd() * 0.16})`);
    }
  }
  else {
    for (let i = 0; i < 40; i++) {
      blob(rnd() * 2048, 200 + rnd() * 624, 30 + rnd() * 110, 'rgba(60,58,56,0.28)');
    }
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * 2048;
      const y = rnd() * 1024;
      const r = 1 + rnd() * rnd() * 16;
      blob(x, y, r, 'rgba(190,186,180,0.35)');
      blob(x + r * 0.15, y + r * 0.15, r * 0.75, 'rgba(70,68,66,0.35)');
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export class Preview {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(60, 1, 1, 2e9);
  private readonly loader = new GLTFLoader();
  /** Everything fixed to the zone, moved so that the ship stays at the origin. */
  private readonly zoneGroup = new Group();
  private readonly ship = new Group();
  private readonly dust: Points;
  private readonly dustSeeds: Float32Array;
  private readonly stars: Points;
  /** The chase camera, as GameEngine flies it inside OpenSpace. */
  private readonly chase = new ChaseCamera();
  /** Points to the zone's station, as GameEngine's screen marker does in OpenSpace. */
  private readonly marker = document.createElement('div');

  private data: GameData | null = null;
  private state: GameState | null = null;
  private paused = false;
  private controls: Controls = NoControls;
  private zone = '';
  /** Where the backend says the ship is, flown on from its last update. */
  private target: ShipMotion | null = null;
  /** What is drawn: follows the target smoothly. */
  private shown: ShipMotion | null = null;
  private last = performance.now();
  /** A jump's phase, and when it ends on this page's clock. */
  private jump: { phase: JumpProgress['phase']; ends: number; length: number } | null = null;
  /** Flying out of the zone being left: its ship, until the zone changes halfway. */
  private leaving: ShipMotion | null = null;
  /** The next zone, built halfway through the flight. */
  private nextZone = '';
  /** Where the camera was when the flight began, relative to the ship. */
  private startEye = new Vector3();
  /** The chase camera has just taken over from a jump: let it look ahead again. */
  private arriving = false;

  constructor(parent: HTMLElement) {
    // Logarithmic depth: an 18 m ship and a 12,000 km planet in one picture.
    this.renderer = new WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.domElement.className = 'preview';
    parent.prepend(this.renderer.domElement);
    this.marker.hidden = true;
    parent.append(this.marker);

    // The game's flight plane is x-y, so z is up. The Sun is towards -y (see the note on
    // station positions in game.json).
    this.camera.up.set(0, 0, 1);
    this.scene.background = new Color(0x010206);
    const sun = new DirectionalLight(0xffffff, 3);
    sun.position.set(0.35, -1, 0.35);
    this.scene.add(sun, new AmbientLight(0x8fa8d0, 0.35), this.zoneGroup, this.ship);

    const rnd = random(1337);
    const starPositions = new Float32Array(3000 * 3);
    for (let i = 0; i < starPositions.length; i += 3) {
      const v = new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
      v.multiplyScalar(StarDistance).toArray(starPositions, i);
    }
    this.stars = this.points(starPositions, 1.6, 0xdfe8ff);
    this.dustSeeds = new Float32Array(DustCount * 3).map(() => rnd() * DustBox);
    this.dust = this.points(new Float32Array(DustCount * 3), 2, 0x9fb4d0);
    this.scene.add(this.stars, this.dust);

    const resize = () => {
      this.renderer.setSize(innerWidth, innerHeight);
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
    };
    addEventListener('resize', resize);
    resize();

    // Mouse on the 3D view, as in OpenSpace: drag with either button to swing the
    // camera round, wheel to zoom. The panels sit on top, so they keep their own clicks.
    // The canvas is behind the page, so empty space may report the page itself.
    const canvas = this.renderer.domElement;
    const onView = (e: Event) =>
      e.target === canvas || e.target === document.body || e.target === document.documentElement;
    addEventListener('contextmenu', (e) => { if (onView(e)) e.preventDefault(); });
    addEventListener('pointerdown', (e) => {
      if (!onView(e) || (e.button !== 0 && e.button !== 2)) return;
      this.chase.startDrag();
    });
    addEventListener('pointermove', (e) => this.chase.drag(e.movementX, e.movementY));
    addEventListener('pointerup', () => this.chase.endDrag());
    addEventListener('pointercancel', () => this.chase.endDrag());
    addEventListener('blur', () => this.chase.endDrag());
    addEventListener('wheel', (e) => {
      if (!onView(e)) return;
      e.preventDefault();
      // About one step per notch of a wheel; trackpads give smaller, more frequent ones.
      this.chase.wheel(-e.deltaY / 100);
    }, { passive: false });

    this.renderer.setAnimationLoop(() => this.frame());
  }

  private points(positions: Float32Array, size: number, color: number): Points {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    const points = new Points(geometry, new PointsMaterial({
      size, color, sizeAttenuation: false, transparent: true, depthWrite: false,
      blending: AdditiveBlending,
    }));
    points.frustumCulled = false;
    return points;
  }

  setControls(controls: Controls): void {
    this.controls = controls;
  }

  setOverhead(overhead: boolean): void {
    this.chase.overhead = overhead;
  }

  update(data: GameData, state: GameState, paused: boolean, jump: JumpProgress | null = null): void {
    if (this.data !== data) {
      this.data = data;
      this.zone = '';
      this.ship.clear();
      this.addModel(this.ship, data.ship);
    }
    const flying = jump?.phase === 'flight';
    if (flying && this.jump?.phase !== 'flight' && this.zone && this.zone !== state.zone && this.shown) {
      // The flight has begun: keep showing the zone being left until halfway.
      this.leaving = { ...this.shown, vx: 0, vy: 0 };
      this.nextZone = state.zone;
      this.startEye.copy(this.camera.position);
    }
    if (!flying && this.jump?.phase === 'flight') {
      // Arrived: the chase camera takes over, looking at the ship, then looks ahead.
      this.leaving = null;
      this.chase.lookAhead = 0;
      this.chase.raise = 0;
      this.chase.snap();
      this.arriving = true;
    }
    this.jump = jump && {
      phase: jump.phase, ends: performance.now() + jump.left * 1000, length: jump.length,
    };
    if (this.leaving) {
      this.state = state;
      this.paused = paused;
      this.target = { ...state.ship };
      return;
    }
    const jumped = this.zone !== state.zone;
    const teleported = jumped || this.state?.docked !== state.docked;
    this.state = state;
    this.paused = paused;
    this.target = { ...state.ship };
    if (teleported || !this.shown) {
      this.shown = { ...state.ship };
      this.chase.snap();
    }
    if (jumped) this.buildZone(state.zone);
  }

  /** The thing's model, else its placeholder when the model can't be loaded. */
  private addModel(group: Group, thing: Modelled): void {
    const load = (m: Modelled['placeholder'], next?: () => void): void => {
      if (!m?.model) return;
      this.loader.load(modelUrl(m.model), (gltf) => {
        gltf.scene.scale.setScalar(m.modelScale ?? 1);
        group.add(gltf.scene);
      }, undefined, (e) => {
        console.warn(`Could not load ${m.model}`, e);
        next?.();
      });
    };
    const own = thing.model ? { model: thing.model, modelScale: thing.modelScale } : undefined;
    if (own) load(own, () => load(thing.placeholder));
    else load(thing.placeholder);
  }


  private buildZone(id: string): void {
    this.zone = id;
    this.zoneGroup.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as MeshStandardMaterial[]) {
        m.map?.dispose();
        m.dispose();
      }
    });
    this.zoneGroup.clear();
    const zone = this.data!.zones.find((z) => z.id === id);
    if (!zone) return;
    const planet = new Mesh(
      new SphereGeometry(zone.bodyRadius, 256, 128),
      new MeshStandardMaterial({
        map: planetTexture(/earth/i.test(zone.anchorNode) ? 'earth' : 'moon'), roughness: 1,
      }),
    );
    // Sphere poles are on y; the flight plane's normal is z.
    planet.rotation.x = Math.PI / 2;
    this.zoneGroup.add(planet);
    for (const s of this.data!.stations.filter((x) => x.zone === id)) {
      const group = new Group();
      group.position.set(s.position[0], s.position[1], 0);
      this.addModel(group, s);
      this.zoneGroup.add(group);
    }
  }

  private frame(): void {
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    const { data, state } = this;
    if (data && state && this.target && this.shown) {
      const radius = data.zones.find((z) => z.id === state.zone)?.bodyRadius ?? 0;
      if (this.jump?.phase === 'flight') {
        this.flyJump(state);
        this.renderer.render(this.scene, this.camera);
        return;
      }
      if (!state.docked && !this.paused) {
        // Updates come ten times a second: fly on between them, and close any gap gently.
        const stats = shipFor(data, state.race);
        this.target = stepFlight(this.target, this.controls, stats, dt, radius);
        this.shown = stepFlight(this.shown, this.controls, stats, dt, radius);
        const k = Math.min(1, dt * 8);
        const turn = Math.atan2(
          Math.sin(this.target.heading - this.shown.heading),
          Math.cos(this.target.heading - this.shown.heading),
        );
        this.shown = {
          ...this.target,
          x: this.shown.x + (this.target.x - this.shown.x) * k,
          y: this.shown.y + (this.target.y - this.shown.y) * k,
          heading: this.shown.heading + turn * k,
        };
      }
      this.place(this.shown, state.docked !== null, now / 1000, dt);
    }
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * A diamond round the zone's station when it's on screen, or an arrow at the edge of
   * the screen pointing to it; hidden while docked or close. Same rules as GameEngine's
   * RenderableScreenMarker and the backend's settings for it.
   */
  private placeMarker(m: ShipMotion, docked: boolean): void {
    const station = this.data?.stations.find((s) => s.zone === this.zone);
    const at = station && new Vector3(station.position[0] - m.x, station.position[1] - m.y, 0);
    const hideWithin = MarkerStationRadius * (station?.modelScale ?? 1) * MarkerHideRadii;
    if (docked || !at || at.distanceTo(this.camera.position) < hideWithin) {
      this.marker.hidden = true;
      return;
    }
    this.camera.updateMatrixWorld();
    const behind = at.clone().applyMatrix4(this.camera.matrixWorldInverse).z > 0;
    const ndc = at.clone().project(this.camera);
    const half = { x: innerWidth / 2, y: innerHeight / 2 };
    // From the centre of the screen, y up; behind the camera the projection turns round.
    let x = ndc.x * half.x;
    let y = ndc.y * half.y;
    if (behind) {
      x = -x;
      y = -y;
    }
    const onScreen = !behind && Math.abs(x) <= half.x && Math.abs(y) <= half.y;
    let angle = 0;
    if (!onScreen) {
      const length = Math.hypot(x, y);
      const dx = length > 1e-6 ? x / length : 0;
      const dy = length > 1e-6 ? y / length : -1;
      const reach = Math.min(
        dx ? (half.x - MarkerMargin) / Math.abs(dx) : Infinity,
        dy ? (half.y - MarkerMargin) / Math.abs(dy) : Infinity,
      );
      x = dx * reach;
      y = dy * reach;
      // The arrow points up the screen before turning; screen y runs down.
      angle = Math.atan2(dx, dy);
    }
    this.marker.hidden = false;
    this.marker.className = `marker ${onScreen ? 'diamond' : 'arrow'}`;
    this.marker.style.left = `${half.x + x}px`;
    this.marker.style.top = `${half.y - y}px`;
    this.marker.style.rotate = onScreen ? '' : `${angle}rad`;
  }

  /**
   * The camera's flight between zones. Out along a line from the planet through the ship
   * and up, so the planet sits behind the ship and shrinks; then the same in reverse at
   * the next zone, ending where the chase camera takes over.
   */
  private flyJump(state: GameState): void {
    const jump = this.jump!;
    const p = jump.length > 0 ? Math.min(1, 1 - (jump.ends - performance.now()) / (jump.length * 1000)) : 1;
    if (p >= 0.5 && this.leaving) {
      this.leaving = null;
      this.buildZone(this.nextZone);
      this.shown = { ...state.ship };
      this.target = { ...state.ship };
    }
    const m = this.leaving ?? this.shown!;
    const outward = new Vector3(m.x, m.y, 0).normalize();
    outward.z = JumpRise;
    outward.normalize();
    const smooth = (t: number) => t * t * (3 - 2 * t);
    let from: Vector3;
    let t: number;
    if (this.leaving) {
      from = this.startEye.clone();
      t = smooth(p / 0.5);
    }
    else {
      from = new Vector3(...arrivalPose(m.heading, this.chase.overhead, this.chase.zoom).eye);
      t = smooth((1 - p) / 0.5);
    }
    // Turn towards the outward line early, while still close, then go out along it.
    const near = from.length();
    const direction = from.clone().normalize().lerp(outward, Math.min(1, t * 3)).normalize();
    const distance = near * (JumpFarDistance / near) ** t;
    this.zoneGroup.position.set(-m.x, -m.y, 0);
    this.ship.rotation.z = m.heading;
    this.ship.visible = true;
    this.camera.position.copy(direction.multiplyScalar(distance));
    this.camera.lookAt(0, 0, 0);
    this.stars.position.copy(this.camera.position);
    this.dust.visible = false;
    this.marker.hidden = true;
  }

  private place(m: ShipMotion, docked: boolean, seconds: number, dt: number): void {
    this.zoneGroup.position.set(-m.x, -m.y, 0);
    this.ship.rotation.z = m.heading;
    // Docked ships sit inside the station's hub; look at the station instead.
    this.ship.visible = !docked;
    if (docked) {
      const a = Math.atan2(m.y, m.x) + Math.sin(seconds * 0.05) * 0.6;
      this.camera.position.set(Math.cos(a) * 7500, Math.sin(a) * 7500, 2600);
      this.camera.lookAt(0, 0, 0);
    }
    else {
      const steering = this.controls.left || this.controls.right;
      const { eye, target } = this.chase.step(dt, m.heading, Math.hypot(m.vx, m.vy), steering);
      if (this.arriving) {
        this.arriving = false;
        this.chase.lookAhead = ChaseFraming.lookAhead;
        this.chase.raise = ChaseFraming.raise;
      }
      this.camera.position.set(...eye);
      this.camera.lookAt(...target);
    }

    this.placeMarker(m, docked);
    this.stars.position.copy(this.camera.position);
    // Specks stay put in the zone and wrap round into a box about the ship.
    this.dust.visible = !docked;
    const position = this.dust.geometry.getAttribute('position') as BufferAttribute;
    const p = position.array as Float32Array;
    const wrap = (v: number) => ((v % DustBox) + DustBox) % DustBox - DustBox / 2;
    for (let i = 0; i < p.length; i += 3) {
      p[i] = wrap(this.dustSeeds[i]! - m.x);
      p[i + 1] = wrap(this.dustSeeds[i + 1]! - m.y);
      p[i + 2] = wrap(this.dustSeeds[i + 2]!);
    }
    position.needsUpdate = true;
  }
}
