// The system map: a small 3D model of the star system the ship is in, beside the ship
// like the galaxy map (see notes/galaxy-map.md). The star, its planets moving on their
// orbits with their trails, and the places the ship can jump to in the system. The zone
// picked to jump to has a marker, and so does the one the ship is in. GameEngine's
// RenderableScreenMarker draws the markers, so they need GameEngine.
//
// It is scaled so the farthest place to jump to is `systemMapRadius` metres out; bodies
// beyond that (Sol's outer planets) reach past it.

import { type EngineConnection } from '@common/backend';
import {
  deepSpaceDistance, type GalaxySettings, generatedZone, type Orbit, planetOrbit,
  type StarSystem, type Zone,
} from '@freestartrader/shared';
import { kepler, orbitFrame, planetColour } from './starSystemNodes.js';

type Vec3 = [number, number, number];

const Au = 1.49597871e11;

/** A body on the map. Ones with an orbit move round `parent` (the star when left out). */
export interface MapBody {
  name: string;
  kind: 'star' | 'planet' | 'moon' | 'point';
  colour: Vec3;
  orbit?: Orbit;
  /** Ecliptic axes, metres from the star, for bodies without an orbit. */
  position?: Vec3;
  parent?: string;
}

/** Sol's planets and the Moon, from common/assets/solarsystem/orbits.asset. */
export interface SolOrbits {
  planets: { name: string; orbit: Orbit }[];
  moon: Orbit;
}

const SolColours: Record<string, Vec3> = {
  Mercury: [0.6, 0.58, 0.55], Venus: [0.9, 0.8, 0.6], Earth: [0.3, 0.5, 0.9],
  Mars: [0.85, 0.4, 0.25], Jupiter: [0.85, 0.75, 0.6], Saturn: [0.9, 0.85, 0.65],
  Uranus: [0.6, 0.85, 0.9], Neptune: [0.35, 0.5, 0.95], Moon: [0.7, 0.7, 0.7],
};

/** What the map shows for a system. */
export function mapBodies(system: StarSystem, starColour: Vec3, sol: SolOrbits | null): MapBody[] {
  const star: MapBody = { name: system.name, kind: 'star', colour: starColour };
  if (system.id === 'sol') {
    if (!sol) return [star];
    return [
      { ...star, name: 'Sun', colour: [1, 0.9, 0.6] },
      ...sol.planets.map((p): MapBody => ({
        name: p.name, kind: 'planet', colour: SolColours[p.name] ?? [0.7, 0.7, 0.7], orbit: p.orbit,
      })),
      { name: 'Moon', kind: 'moon', colour: SolColours['Moon']!, orbit: sol.moon, parent: 'Earth' },
    ];
  }
  return [
    star,
    { name: `Deep space`, kind: 'point', colour: [0.6, 0.8, 1], position: [deepSpaceDistance(system), 0, 0] },
    ...system.planets.flatMap((p): MapBody[] => {
      const orbit = planetOrbit(p);
      return orbit ? [{ name: p.name, kind: 'planet', colour: planetColour(p.radius), orbit }] : [];
    }),
  ];
}

/** The body a zone is round, by name. */
export function zoneBody(zone: Zone, bodies: readonly MapBody[]): MapBody | undefined {
  if (generatedZone(zone.id)?.planet === null) return bodies.find((b) => b.kind === 'point');
  return bodies.find((b) => b.name === zone.body);
}

/** Metres from the star of a body's farthest point. */
function reach(body: MapBody, bodies: readonly MapBody[]): number {
  if (body.position) return Math.hypot(...body.position);
  if (!body.orbit) return 0;
  const own = body.orbit.semiMajorAxis * Au * (1 + body.orbit.eccentricity);
  const parent = bodies.find((b) => b.name === body.parent);
  return own + (parent ? reach(parent, bodies) : 0);
}

const nodeName = (name: string) => name.replace(/[^A-Za-z0-9]+/g, '_');

export class SystemMap {
  private open = false;
  private added = false;
  private markers = false;
  private bodies: MapBody[] = [];
  private zones: Zone[] = [];
  private current: string | null = null;
  private selected: string | null = null;
  private readonly root: string;

  constructor(
    private readonly engine: EngineConnection,
    private readonly settings: Required<Pick<GalaxySettings, 'systemMapRadius' | 'systemMapBodySize'>>,
    private readonly prefix: string,
  ) {
    this.root = `${prefix}SystemMap`;
  }

  /**
   * Adds the map under `frame` (a node on the ecliptic axes beside the ship) for the
   * system whose `zones` the ship can jump between; `current` is the one it's in.
   */
  async add(
    frame: string, system: StarSystem, bodies: MapBody[], zones: Zone[], current: string,
    engineFlight: boolean,
  ): Promise<void> {
    this.added = false;
    this.markers = engineFlight;
    this.bodies = bodies;
    this.zones = zones;
    this.current = current;
    const targets = zones.map((z) => zoneBody(z, bodies)).filter((b) => b !== undefined);
    const far = Math.max(...(targets.length ? targets : bodies).map((b) => reach(b, bodies)), 1);
    const scale = this.settings.systemMapRadius / far;
    const exoplanets = system.id !== 'sol';
    const gui = { Path: '/Free Star Trader/System map', Hidden: true };
    const add = (node: object) => this.engine.call('openspace.addSceneGraphNode', [node]);

    await add({
      Identifier: this.root,
      Parent: frame,
      Transform: { Scale: { Type: 'StaticScale', Scale: scale } },
      GUI: { Name: 'System map', ...gui },
    });
    // The archive's orbits are in the plane of the sky; Sol's in the ecliptic.
    const orbits = `${this.root}_Orbits`;
    await add({
      Identifier: orbits,
      Parent: this.root,
      Transform: exoplanets
        ? { Rotation: { Type: 'StaticRotation', Rotation: orbitFrame(system) } }
        : {},
      GUI: { Name: 'System map orbits', ...gui },
    });
    for (const body of bodies) {
      const id = this.bodyNode(body);
      const parent = body.parent
        ? this.bodyNode(bodies.find((b) => b.name === body.parent)!)
        : body.orbit ? orbits : this.root;
      const translation = body.orbit
        ? kepler(body.orbit)
        : { Type: 'StaticTranslation', Position: body.position ?? [0, 0, 0] };
      const size = this.settings.systemMapBodySize * (body.kind === 'star' ? 2 : body.kind === 'moon' ? 0.6 : 1);
      await add({
        Identifier: id,
        Parent: parent,
        Transform: { Translation: translation },
        Renderable: {
          Type: 'RenderableGlobe',
          Enabled: this.open,
          // Drawn this many metres across on the map, whatever the scale.
          Radii: size / 2 / scale,
          PerformShading: false,
          Layers: {
            ColorLayers: [{ Identifier: 'Colour', Type: 'SolidColor', Color: body.colour, Enabled: true }],
          },
        },
        GUI: { Name: `${body.name} (map)`, ...gui },
      });
      if (body.orbit) {
        await add({
          Identifier: `${id}_Trail`,
          Parent: parent,
          Renderable: {
            Type: 'RenderableTrailOrbit',
            Enabled: this.open,
            Period: body.orbit.period,
            Resolution: 1000,
            Translation: kepler(body.orbit),
            Color: body.colour,
          },
          GUI: { Name: `${body.name} trail (map)`, ...gui },
        });
      }
    }
    this.added = true;
    await this.addMarker('Here', this.current, [0.4, 0.85, 1]);
    await this.addMarker('Picked', this.selected, [1, 0.671, 0.18]);
  }

  get isOpen(): boolean {
    return this.open;
  }

  setOpen(open: boolean): void {
    this.open = open;
    if (!this.added) return;
    for (const body of this.bodies) {
      const id = this.bodyNode(body);
      this.set(`Scene.${id}.Renderable.Enabled`, open);
      if (body.orbit) this.set(`Scene.${id}_Trail.Renderable.Enabled`, open);
    }
    for (const [name, zone] of [['Here', this.current], ['Picked', this.selected]] as const) {
      if (zone && this.markers) this.set(`Scene.${this.root}_${name}.Renderable.Enabled`, open);
    }
  }

  /** Marks a zone to jump to, or none. */
  async select(zone: string | null): Promise<void> {
    if (zone === this.selected) return;
    this.selected = zone;
    if (!this.added) return;
    await this.addMarker('Picked', zone, [1, 0.671, 0.18]);
  }

  /** A marker on a zone's body, replacing the one of that name; GameEngine only. */
  private async addMarker(name: string, zoneId: string | null, colour: Vec3): Promise<void> {
    if (!this.markers) return;
    const id = `${this.root}_${name}`;
    this.engine.runScript(`if openspace.hasSceneGraphNode("${id}") then openspace.removeSceneGraphNode("${id}") end`);
    const zone = this.zones.find((z) => z.id === zoneId);
    const body = zone && zoneBody(zone, this.bodies);
    if (!body) return;
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: id,
      Parent: this.bodyNode(body),
      Renderable: { Type: 'RenderableScreenMarker', Enabled: this.open, Color: colour },
      GUI: { Name: `System map: ${name.toLowerCase()}`, Path: '/Free Star Trader/System map', Hidden: true },
    }]);
  }

  private bodyNode(body: MapBody): string {
    return `${this.root}_${nodeName(body.name)}`;
  }

  private set(uri: string, value: unknown): void {
    this.engine.call('openspace.setPropertyValueSingle', [uri, value]).catch(() => {});
  }
}
