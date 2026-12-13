// Puts the game into OpenSpace's scene: a node per station and one for the player's
// ship, on the flat flight plane of the current zone. A zone's plane is the ecliptic
// plane through its body (the anchor nodes have no rotation of their own), with x and y
// in metres from the body's centre.
//
// With OpenSpace's GameEngine module, the ship is a BodyTranslation that flies itself
// every frame from the keyboard, with GameEngine's chase camera; the backend reads its
// motion back. Without it (for example on a stock nightly), the backend flies the ship
// as a placeholder, setting its position many times a second.
//
// The star system the ship is in sits at the scene's origin, so flying in any system is
// as precise as flying round Earth. Everything else moves instead: the Sol system and
// OpenSpace's star field shift by minus the current system's position, so the sky looks
// as it would from there. Another system's star, planets and deep-space zone are nodes
// of ours, added on arriving and removed on leaving (see notes/galaxy-map.md).

import { type EngineConnection, firstReturn, type ModelLibrary } from '@common/backend';
import type {
  GameData, Modelled, ShipMotion, ShipType, StarSystem, Station, Zone,
} from '@freestartrader/shared';
import {
  arrivalPose, ChaseFraming, DeepSpaceNode, deepSpaceDistance, DefaultGalaxy, EclipticToGalactic,
  galacticMetres, generatedZone, keepOutRadius, type MapView, systemOfZone, zoneById, zonesOfSystem,
} from '@freestartrader/shared';
import { readFile } from 'node:fs/promises';
import { GalaxyMap } from './galaxyMap.js';
import { StarCatalogue } from './starCatalogue.js';
import { planetNodes, starColour, starNodes } from './starSystemNodes.js';
import { mapBodies, type SolOrbits, SystemMap } from './systemMap.js';

// Every node this game adds starts with this, so a resync can remove them all.
const NodePrefix = 'StarTrader_';
export const ShipNode = `${NodePrefix}Ship`;
const DustNode = `${NodePrefix}Dust`;
/**
 * Another star system's node, on the ecliptic axes. Its star and planets
 * (starSystemNodes.ts) and DeepSpaceNode hang from it.
 */
const SystemNode = `${NodePrefix}System`;
const StarNode = `${NodePrefix}Star`;
/** Child of SystemNode in the frame the system's planets' orbits are given in. */
const OrbitsNode = `${NodePrefix}Orbits`;
/**
 * The maps' place beside the ship, to the right on screen. Behind the ship, that's ahead
 * and off its right side: ChaseOffset, in the ship's own frame, then ChaseFrame, which keeps the
 * zone's axes as the ship turns. Overhead, with north at the top, it's east (+x):
 * OverheadFrame keeps the zone's axes, then OverheadOffset. The maps hang from MapFrame,
 * which moves between ChaseFrame and OverheadOffset with the view.
 */
const ChaseOffset = `${NodePrefix}MapChaseOffset`;
const ChaseFrame = `${NodePrefix}MapChaseFrame`;
const OverheadFrame = `${NodePrefix}MapOverheadFrame`;
const OverheadOffset = `${NodePrefix}MapOverheadOffset`;
const MapFrame = `${NodePrefix}MapFrame`;
/**
 * Nodes of OpenSpace's scene that stay put relative to the galaxy: the root of the Sol
 * system (common/assets/solarsystem/frames.asset) and the star field. They shift when
 * the ship is in another system.
 */
const GalaxyNodes = ['Kepler_Ecliptic', 'Stars'];

/** Removes the nodes, children and all, that exist. */
const removeNodesScript = (ids: string[]) => ids
  .map((id) => `if openspace.hasSceneGraphNode("${id}") then openspace.removeSceneGraphNode("${id}") end`)
  .join('\n');

// A node's children go with it, so some may be gone by the time the loop reaches them.
const RemoveOurNodesScript = `
for _, id in ipairs(openspace.sceneGraphNodes()) do
  if string.sub(id, 1, ${NodePrefix.length}) == "${NodePrefix}"
      and openspace.hasSceneGraphNode(id) then
    openspace.removeSceneGraphNode(id)
  end
end`;

/** The ship's motion, all from the same moment. */
const ReadShipScript = `
local body = "Scene.${ShipNode}.Translation."
local p = openspace.propertyValue(body .. "Position")
local v = openspace.propertyValue(body .. "Velocity")
return { p[1], p[2], v[1], v[2], openspace.propertyValue(body .. "Heading") }`;

/** Models are lit by their system's star. */
const starLight = (node: string) => [{
  Type: 'SceneGraphLightSource', Identifier: 'Star', Node: node, Intensity: 1.0,
}];

/** How far to the right of a station its planet appears while docked, radians. */
const DockedViewAngle = 0.4;
/** Radius of the station models before scaling, metres. */
const StationRadius = 60;
/** Station markers hide within this many station radii of the camera. */
const MarkerHideRadii = 2.5;
/** Camera distance from the ship and height above its plane, metres. */
const CameraDistance = 160;
const CameraHeight = 50;
/** After a jump's camera path should have ended, how long to wait for it, milliseconds. */
const PathGraceMs = 2000;
/** How long the chase camera looks at the ship after a jump before it looks ahead, ms. */
const LookAheadDelayMs = 300;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class SceneMirror {
  private ready = false;
  private engineFlight = false;
  /** The player wants the overhead view; never used while docked. */
  private overhead = ChaseFraming.startOverhead;
  private viewingStation = false;
  /** The camera is flying between zones; markers stay hidden. */
  private travelling = false;
  /** The player wants the station markers in the view. */
  markersInView = true;
  /** The zone the ship is in. */
  private zoneId = '';
  /** The ship as the player's race flies it; used whenever the ship is added. */
  shipStats: ShipType;
  /** Star systems the player has visited; the galaxy map shows what's near them. */
  visitedSystems: readonly string[] = [];
  private readonly galaxyMap: GalaxyMap;
  private readonly systemMap: SystemMap;
  /** The map showing beside the ship. */
  private mapView: MapView = 'off';
  /** The node that lights the ship: the star of the system it's in. */
  private light = 'Sun';
  /** The system the ship is in, the colour of its star, and its planets in the scene. */
  private system: StarSystem | undefined;
  private starColour: [number, number, number] = [1, 1, 1];
  private readonly planets = new Set<string>();
  /**
   * OpenSpace's star catalogue: adds its nearby stars to the systems, and hides its own
   * copy of the star of the system the ship is in.
   */
  private readonly catalogue: StarCatalogue;

  constructor(
    private readonly engine: EngineConnection,
    private readonly data: GameData,
    private readonly models: ModelLibrary,
    /** The star systems; the first resync adds those from OpenSpace's star catalogue. */
    private readonly systems: StarSystem[],
    /** Sol's orbits for its system map; without them it shows only the Sun. */
    private readonly solOrbits: SolOrbits | null = null,
  ) {
    this.shipStats = data.ship;
    this.galaxyMap = new GalaxyMap(engine, systems, data.galaxy, NodePrefix);
    this.systemMap = new SystemMap(engine, { ...DefaultGalaxy, ...data.galaxy }, NodePrefix);
    this.catalogue = new StarCatalogue(engine);
  }

  get map(): MapView {
    return this.mapView;
  }

  /** Shows the system map or the galaxy map beside the ship, or neither. */
  setMap(view: MapView): void {
    this.mapView = view;
    this.systemMap.setOpen(view === 'system');
    this.galaxyMap.setOpen(view === 'galaxy');
  }

  /** Marks a system on the galaxy map, or none. */
  selectSystem(system: string | null): void {
    this.galaxyMap.select(system).catch((e: Error) => console.warn(`Galaxy map: ${e.message}`));
  }

  /** Marks a zone on the system map, or none. */
  selectZone(zone: string | null): void {
    this.systemMap.select(zone).catch((e: Error) => console.warn(`System map: ${e.message}`));
  }

  /** After the player visits a new system: the map shows what's now in reach. */
  async updateGalaxyMap(): Promise<void> {
    if (!this.ready) return;
    await this.galaxyMap.update(this.visitedSystems, systemOfZone(this.data, this.zoneId));
  }

  /** True once the zones' anchor nodes exist and our nodes are in place. */
  get isReady(): boolean {
    return this.ready;
  }

  /** True when OpenSpace's GameEngine module flies the ship. */
  get flightInEngine(): boolean {
    return this.ready && this.engineFlight;
  }

  /**
   * Removes our nodes and adds the stations and the ship. Returns false when the
   * scene isn't loaded yet (anchor nodes missing); the caller retries.
   */
  async resync(zone: string, ship: ShipMotion): Promise<boolean> {
    for (const z of this.data.zones) {
      const has = await this.engine.call('openspace.hasSceneGraphNode', [z.anchorNode], {
        returnValue: true,
      });
      if (firstReturn(has) !== true) {
        this.ready = false;
        return false;
      }
    }
    const hasGameEngine = await this.engine.call(
      'openspace.hasProperty', ['Modules.GameEngine.PlayerBody'], { returnValue: true },
    );
    this.engineFlight = firstReturn(hasGameEngine) === true;
    console.log(this.engineFlight
      ? 'Flight: GameEngine module'
      : 'Flight: backend placeholder (no GameEngine module)');
    // The first time, this reads the whole catalogue: a second or two.
    await this.catalogue.addSystems(
      this.systems, this.data.galaxy?.catalogueDistance ?? DefaultGalaxy.catalogueDistance,
    );
    this.engine.runScript(RemoveOurNodesScript);
    await this.enterSystem(systemOfZone(this.data, zone));
    await this.addPlanet(zone);
    for (const s of this.data.stations) {
      const anchor = this.zone(s.zone).anchorNode;
      await this.engine.call('openspace.addSceneGraphNode', [{
        Identifier: `${NodePrefix}Station_${s.id}`,
        Parent: anchor,
        Transform: {
          Translation: { Type: 'StaticTranslation', Position: [s.position[0], s.position[1], 0] },
          // Facing a little past the planet, so it is behind the station in the docked
          // view, which looks along the station's +x.
          Rotation: {
            Type: 'StaticRotation',
            Rotation: [0, 0, Math.atan2(-s.position[1], -s.position[0]) + DockedViewAngle],
          },
        },
        Renderable: this.model(s, 'Sun'),
        GUI: { Name: s.name, Path: '/Free Star Trader/Stations' },
      }]);
      if (this.engineFlight) await this.addMarker(s);
    }
    await this.addShip(zone, ship);
    await this.addDust(zone);
    this.zoneId = zone;
    this.ready = true;
    this.showMarkers();
    return true;
  }

  /**
   * GameEngine only: a marker that points the way to a station when it's off screen
   * and frames it when it's far away. A node of its own beside the station, so that
   * removing our nodes never trips over a child that went with its parent.
   */
  private async addMarker(s: Station): Promise<void> {
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: `${NodePrefix}Marker_${s.id}`,
      Parent: this.zone(s.zone).anchorNode,
      Transform: {
        Translation: { Type: 'StaticTranslation', Position: [s.position[0], s.position[1], 0] },
      },
      Renderable: {
        Type: 'RenderableScreenMarker',
        Enabled: false,
        // The interface's amber (--amber in style.css).
        Color: [1, 0.671, 0.18],
        // Close in, the station fills the view by itself.
        MinDistance: StationRadius * (s.modelScale ?? 1) * MarkerHideRadii,
      },
      GUI: { Name: `${s.name} marker`, Path: '/Free Star Trader/Stations', Hidden: true },
    }]);
  }

  /** Shows the station markers in the view, or hides them. */
  setMarkersInView(shown: boolean): void {
    this.markersInView = shown;
    this.showMarkers();
  }

  /**
   * Markers show for the stations in the ship's zone, not while docked, and not when the
   * player has turned them off.
   */
  private showMarkers(): void {
    if (!this.flightInEngine) return;
    for (const s of this.data.stations) {
      this.set(
        `Scene.${NodePrefix}Marker_${s.id}.Renderable.Enabled`,
        this.markersInView && s.zone === this.zoneId && !this.viewingStation && !this.travelling,
      );
    }
  }

  /**
   * A jump's flight: the ship moves to the other zone at once, and the camera follows it
   * there along an OpenSpace camera path that takes `seconds`, looking back at the planet
   * it leaves and then ahead to the ship. It stops where the chase camera would be, but looking at the ship
   * itself; arrive() hands it back to the chase camera. Without GameEngine the ship just
   * moves, and the camera with it.
   */
  async jumpTo(zone: string, ship: ShipMotion, seconds: number): Promise<void> {
    if (!this.ready) return;
    if (!this.engineFlight) {
      await this.moveShipTo(zone, ship);
      return;
    }
    const m = 'Modules.GameEngine.';
    const zoom = await this.engine
      .call('openspace.propertyValue', [`${m}ChaseZoom`], { returnValue: true })
      .then(firstReturn, () => 1);
    // Let go of the ship before it goes: the camera stays put, held by the zone it is
    // leaving, until the path takes it. A dragged camera comes back behind the ship.
    this.set(`${m}ChaseNode`, '');
    this.set(`${m}PlayerBody`, '');
    this.set(`${m}ChaseOrbit`, 0);
    this.set(`${m}ChaseTilt`, 0);
    this.set('NavigationHandler.OrbitalNavigator.Anchor', this.zone(this.zoneId).anchorNode);
    this.travelling = true;
    await this.moveShipTo(zone, ship);
    const { eye } = arrivalPose(
      ship.heading, this.overhead, typeof zoom === 'number' && zoom > 0 ? zoom : 1,
    );
    // This path type turns to look at the planet being left (the camera's anchor when it
    // starts), pans across to the ship, and ends in the pose given. Other types keep the
    // starting view, which looks down on the flight plane and so sees neither planet.
    await this.engine.call('openspace.pathnavigation.createPath', [{
      TargetType: 'NavigationState',
      NavigationState: {
        Anchor: ShipNode,
        // The zone's axes are the flight plane's; the ship's own turn with its heading.
        ReferenceFrame: this.zone(zone).anchorNode,
        Position: eye,
        Up: [0, 0, 1],
      },
      Duration: seconds,
      PathType: 'AvoidCollisionWithLookAt',
    }]);
  }

  /**
   * The end of a jump: once the camera path is over, the chase camera takes over from
   * where it stopped, looking at the ship, and then eases round to look ahead of it.
   */
  async arrive(ship: ShipMotion): Promise<void> {
    if (!this.travelling) {
      this.followShip(ship);
      return;
    }
    for (let waited = 0; waited < PathGraceMs; waited += 100) {
      const flying = await this.engine
        .call('openspace.navigation.isFlying', [], { returnValue: true })
        .then(firstReturn, () => false);
      if (flying !== true) break;
      await sleep(100);
    }
    this.followShip(ship, 0, 0);
    await sleep(LookAheadDelayMs);
    if (!this.viewingStation) {
      this.set('Modules.GameEngine.ChaseLookAhead', ChaseFraming.lookAhead);
      this.set('Modules.GameEngine.ChaseRaise', ChaseFraming.raise);
    }
  }

  /**
   * A jump to another star system, while the UI's flash hides the screen: the old
   * system goes, the new one comes to the origin, and the ship appears in it with the
   * camera behind it.
   */
  async jumpToSystem(zone: string, ship: ShipMotion): Promise<void> {
    if (!this.ready) return;
    if (this.engineFlight) {
      this.set('Modules.GameEngine.ChaseNode', '');
      this.set('Modules.GameEngine.PlayerBody', '');
    }
    this.set('NavigationHandler.OrbitalNavigator.Anchor', 'Root');
    this.engine.runScript(removeNodesScript([ShipNode, DustNode, DeepSpaceNode, SystemNode]));
    await this.enterSystem(systemOfZone(this.data, zone));
    await this.addPlanet(zone);
    await this.addShip(zone, ship);
    this.zoneId = zone;
    await this.addDust(zone);
    this.followShip(ship, 0);
  }

  /**
   * Puts a star system at the origin: shifts the galaxy (GalaxyNodes) by minus its
   * position and, for a system other than Sol, adds its node, star and deep-space zone.
   * Its old nodes must be gone first.
   */
  private async enterSystem(id: string): Promise<void> {
    const system = this.systems.find((s) => s.id === id);
    if (!system) throw new Error(`Unknown star system "${id}"`);
    this.system = system;
    this.planets.clear();
    const look = await this.galaxyMap.starLook();
    const cmap = look && await readFile(look.colorMap, 'utf8').catch(() => null);
    this.starColour = cmap ? starColour(cmap, system.bv) : [1, 1, 1];
    const shift = id === 'sol' ? [0, 0, 0] : galacticMetres(system).map((v) => -v);
    for (const node of GalaxyNodes) this.set(`Scene.${node}.Translation.Position`, shift);
    this.catalogue.enter(system);
    if (id === 'sol') {
      this.light = 'Sun';
      return;
    }
    this.light = StarNode;
    // Children use the ecliptic axes, like the Sol system's zones. OpenSpace takes the
    // matrix column by column.
    const columns = [0, 1, 2].flatMap((c) => EclipticToGalactic.map((row) => row[c]!));
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: SystemNode,
      Parent: 'Root',
      Transform: { Rotation: { Type: 'StaticRotation', Rotation: columns } },
      GUI: { Name: system.name, Path: '/Free Star Trader', Hidden: true },
    }]);
    const nodes = starNodes(system, SystemNode, StarNode, OrbitsNode, {
      glareTexture: look?.glare ?? '', colour: this.starColour,
    });
    for (const node of nodes) await this.engine.call('openspace.addSceneGraphNode', [node]);
    // The ship arrives at the zone's centre facing the star, on its -x side.
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: DeepSpaceNode,
      Parent: SystemNode,
      Transform: {
        Translation: { Type: 'StaticTranslation', Position: [deepSpaceDistance(system), 0, 0] },
      },
      GUI: { Name: `Deep space, ${system.name}`, Path: '/Free Star Trader', Hidden: true },
    }]);
  }

  /**
   * For a zone round a planet of another system: adds the planet, the first time the
   * ship goes there in this visit to the system.
   */
  private async addPlanet(zone: string): Promise<void> {
    const letter = generatedZone(zone)?.planet;
    if (!letter || !this.system || this.planets.has(letter)) return;
    this.planets.add(letter);
    for (const node of planetNodes(this.system, letter, OrbitsNode, StarNode)) {
      await this.engine.call('openspace.addSceneGraphNode', [node]);
    }
  }

  /** Moves the ship to another zone at once. */
  private async moveShipTo(zone: string, ship: ShipMotion): Promise<void> {
    await this.addPlanet(zone);
    await this.engine.call('openspace.removeSceneGraphNode', [ShipNode]);
    await this.addShip(zone, ship);
    this.zoneId = zone;
    this.showMarkers();
    if (this.engineFlight && this.data.spaceDust) {
      await this.engine.call('openspace.removeSceneGraphNode', [DustNode]);
      await this.addDust(zone);
    }
  }

  /**
   * GameEngine only: a field of specks fixed to the zone, so flying through it shows
   * speed and direction even with nothing else nearby.
   */
  private async addDust(zone: string): Promise<void> {
    const dust = this.data.spaceDust;
    if (!this.engineFlight || !dust) return;
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: DustNode,
      Parent: this.zone(zone).anchorNode,
      Renderable: {
        Type: 'RenderableSpaceDust',
        Count: dust.count,
        BoxSize: dust.boxSize,
        PointSize: dust.pointSize,
        StreakTime: dust.streakTime,
        Opacity: dust.opacity,
      },
      GUI: { Name: 'Space dust', Path: '/Free Star Trader', Hidden: true },
    }]);
  }

  /** Placeholder flight: moves the ship's node, gliding there over `seconds`. */
  updateShip(ship: ShipMotion, seconds: number): void {
    if (!this.ready || this.engineFlight) return;
    this.engine.call('openspace.setPropertyValueSingle', [
      `Scene.${ShipNode}.Translation.Position`, [ship.x, ship.y, 0], seconds,
    ]).catch(() => {});
    this.engine.call('openspace.setPropertyValueSingle', [
      `Scene.${ShipNode}.Rotation.Rotation`, [0, 0, ship.heading], seconds,
    ]).catch(() => {});
    // Keeps the maps on the zone's axes as the ship turns.
    for (const frame of [ChaseFrame, OverheadFrame]) {
      this.engine.call('openspace.setPropertyValueSingle', [
        `Scene.${frame}.Rotation.Rotation`, [0, 0, -ship.heading], seconds,
      ]).catch(() => {});
    }
  }

  /**
   * Teleports the ship: dock, undock, load. With GameEngine this sets the body's
   * motion; otherwise it moves the placeholder node.
   */
  setShip(ship: ShipMotion): void {
    if (!this.ready) return;
    if (!this.engineFlight) {
      this.updateShip(ship, 0);
      return;
    }
    const body = `Scene.${ShipNode}.Translation`;
    this.set(`${body}.Position`, [ship.x, ship.y, 0]);
    this.set(`${body}.Velocity`, [ship.vx, ship.vy, 0]);
    this.set(`${body}.Heading`, ship.heading);
  }

  /** GameEngine flight: the ship's current motion, read from its body. */
  async readShip(): Promise<ShipMotion | null> {
    if (!this.flightInEngine) return null;
    const m = firstReturn(await this.engine.evaluate(ReadShipScript));
    const n = Array.isArray(m) ? m : Object.values(m ?? {});
    if (n.length !== 5 || !n.every(Number.isFinite)) return null;
    const [x, y, vx, vy, heading] = n as [number, number, number, number, number];
    return { x, y, vx, vy, heading };
  }

  /** GameEngine flight: whether the keyboard flies the ship (off while docked). */
  setControlsEnabled(enabled: boolean): void {
    if (this.flightInEngine) this.set('Modules.GameEngine.ControlsEnabled', enabled);
  }

  /**
   * Points the camera at the ship. With GameEngine, its chase camera follows the ship
   * every frame. Otherwise the camera is anchored to the ship from the side away from
   * the planet, looking back past the ship at the planet.
   */
  followShip(ship: ShipMotion, lookAhead = ChaseFraming.lookAhead, raise = ChaseFraming.raise): void {
    if (!this.ready) return;
    if (this.engineFlight) {
      this.travelling = false;
      this.set('NavigationHandler.OrbitalNavigator.Anchor', ShipNode);
      this.set('Modules.GameEngine.PlayerBody', ShipNode);
      this.viewingStation = false;
      this.chase(ShipNode, ChaseFraming.distance, ChaseFraming.height, lookAhead, raise);
      this.showMarkers();
      return;
    }
    // The navigation state's position is in the ship node's frame, which is turned by
    // the ship's heading.
    const outward = Math.atan2(ship.y, ship.x) - ship.heading;
    this.engine.call('openspace.navigation.setNavigationState', [{
      Anchor: ShipNode,
      Position: [
        Math.cos(outward) * CameraDistance, Math.sin(outward) * CameraDistance, CameraHeight,
      ],
      Up: [0, 0, 1],
    }]).catch(() => {});
  }

  /**
   * The view while docked: the whole station, from outside. The ship is inside the hub,
   * where a camera behind it would see only the station's insides. GameEngine only.
   */
  viewStation(id: string): void {
    if (!this.flightInEngine) return;
    const station = this.data.stations.find((s) => s.id === id);
    const radius = StationRadius * (station?.modelScale ?? 1);
    this.viewingStation = true;
    this.showMarkers();
    this.chase(`${NodePrefix}Station_${id}`, radius * 3.1, radius * 1.1, 0);
  }

  /** The player's choice of view: behind the ship, or overhead with north at the top. */
  setOverhead(overhead: boolean): void {
    this.overhead = overhead;
    if (this.ready) this.placeMaps();
    if (this.flightInEngine) {
      this.set('Modules.GameEngine.ChaseOverhead', overhead && !this.viewingStation);
    }
  }

  /**
   * Points GameEngine's chase camera at a node, from where it would settle, without
   * swinging there: the ship or station has just appeared or moved.
   */
  private chase(
    node: string, distance: number, height: number, lookAhead: number, raise = ChaseFraming.raise,
  ): void {
    const m = 'Modules.GameEngine.';
    this.set(`${m}ChaseDistance`, distance);
    this.set(`${m}ChaseHeight`, height);
    this.set(`${m}ChaseLookAhead`, lookAhead);
    this.set(`${m}ChaseRaise`, raise);
    this.set(`${m}OverheadDistance`, ChaseFraming.overheadDistance);
    this.set(`${m}OverheadElevation`, ChaseFraming.overheadElevation);
    this.set(`${m}OverheadMinDistance`, ChaseFraming.overheadMinDistance);
    this.set(`${m}OverheadMaxDistance`, ChaseFraming.overheadMaxDistance);
    this.set(`${m}ChaseSmoothing`, ChaseFraming.smoothing);
    this.set(`${m}ChaseReturnDelay`, ChaseFraming.returnDelay);
    this.set(`${m}ChaseReturnSpeed`, ChaseFraming.returnSpeed);
    this.set(`${m}ChaseReturnSmoothing`, ChaseFraming.returnSmoothing);
    this.set(`${m}ChaseOverhead`, this.overhead && !this.viewingStation);
    this.set(`${m}ChaseNode`, node);
    // After the settings above, which go to OpenSpace in order on one connection.
    this.engine.runScript(`openspace.setPropertyValueSingle("${m}ChaseSnap", nil)`);
  }

  private async addShip(zone: string, ship: ShipMotion): Promise<void> {
    const z = this.zone(zone);
    const stats = this.shipStats;
    const transform = this.engineFlight
      ? {
          Translation: {
            Type: 'BodyTranslation',
            Position: [ship.x, ship.y, 0],
            Velocity: [ship.vx, ship.vy, 0],
            Heading: ship.heading,
            Acceleration: stats.thrust,
            TurnRate: stats.turnRate,
            MaxSpeed: stats.maxSpeed,
            KeepOutRadius: keepOutRadius(z.bodyRadius),
          },
          Rotation: { Type: 'BodyRotation' },
        }
      : {
          Translation: { Type: 'StaticTranslation', Position: [ship.x, ship.y, 0] },
          Rotation: { Type: 'StaticRotation', Rotation: [0, 0, ship.heading] },
        };
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: ShipNode,
      Parent: z.anchorNode,
      Transform: transform,
      Renderable: this.model(this.data.ship, this.light),
      GUI: { Name: this.data.ship.name, Path: '/Free Star Trader' },
    }]);
    await this.addMaps(zone, ship);
  }

  /**
   * The maps beside the ship. They go with the ship's node, so they come back with it.
   * With GameEngine the map frame undoes the ship's turn every frame; without it the
   * frame is turned once, by the heading, and updateShip() keeps it turned.
   */
  /** Moves the maps to the right of the ship on screen, for the view. */
  private placeMaps(): void {
    this.engine.runScript(`if openspace.hasSceneGraphNode("${MapFrame}") then `
      + `openspace.setParent("${MapFrame}", "${this.overhead ? OverheadOffset : ChaseFrame}") end`);
  }

  private async addMaps(zone: string, ship: ShipMotion): Promise<void> {
    const offset = this.data.galaxy?.mapOffset ?? DefaultGalaxy.mapOffset;
    const [ahead, right] = this.data.galaxy?.mapChaseOffset ?? DefaultGalaxy.mapChaseOffset;
    const unturn = this.engineFlight
      ? { Type: 'BodyRotation', Body: ShipNode, Inverse: true }
      : { Type: 'StaticRotation', Rotation: [0, 0, -ship.heading] };
    const gui = (name: string) => ({ Name: name, Path: '/Free Star Trader', Hidden: true });
    const nodes = [
      // The ship's nose is +x and its top +z, so its right side is -y.
      { Identifier: ChaseOffset, Parent: ShipNode, Translation: [ahead, -right, 0] },
      { Identifier: ChaseFrame, Parent: ChaseOffset, Rotation: unturn },
      { Identifier: OverheadFrame, Parent: ShipNode, Rotation: unturn },
      { Identifier: OverheadOffset, Parent: OverheadFrame, Translation: [offset, 0, 0] },
      { Identifier: MapFrame, Parent: this.overhead ? OverheadOffset : ChaseFrame },
    ];
    for (const { Identifier, Parent, Translation, Rotation } of nodes) {
      await this.engine.call('openspace.addSceneGraphNode', [{
        Identifier,
        Parent,
        Transform: {
          ...(Translation ? { Translation: { Type: 'StaticTranslation', Position: Translation } } : {}),
          ...(Rotation ? { Rotation } : {}),
        },
        GUI: gui(Identifier.slice(NodePrefix.length)),
      }]);
    }
    const system = this.system;
    await this.galaxyMap.add(MapFrame, this.engineFlight, this.visitedSystems, systemOfZone(this.data, zone))
      .catch((e: Error) => console.warn(`Galaxy map: ${e.message}`));
    if (!system) return;
    await this.systemMap.add(
      MapFrame, system, mapBodies(system, this.starColour, this.solOrbits),
      zonesOfSystem(this.data, system), zone, this.engineFlight,
    ).catch((e: Error) => console.warn(`System map: ${e.message}`));
  }

  private set(uri: string, value: unknown): void {
    this.engine.call('openspace.setPropertyValueSingle', [uri, value]).catch(() => {});
  }

  /** The thing's model, lit by `light`, else its placeholder, else axes. */
  private model(thing: Modelled, light: string): object {
    for (const m of [thing, thing.placeholder]) {
      if (!m?.model) continue;
      const found = this.models.find(m.model);
      if (found) {
        // Only the model itself is animated, not its placeholder.
        const animation = m === thing && thing.animated
          ? {
              EnableAnimation: true,
              AnimationMode: 'LoopInfinitely',
              // OpenSpace's format: 'YYYY MM DD hh:mm:ss'.
              AnimationStartTime: this.data.startTime.slice(0, 19).replace(/-/g, ' ').replace('T', ' '),
            }
          : {};
        return {
          Type: 'RenderableModel',
          GeometryFile: found,
          ModelScale: m.modelScale ?? 1,
          LightSources: starLight(light),
          ...animation,
        };
      }
    }
    return { Type: 'RenderableCartesianAxes' };
  }

  private zone(id: string): Zone {
    const zone = zoneById(this.data, id, this.system);
    if (!zone) throw new Error(`Unknown zone "${id}"`);
    return zone;
  }
}
