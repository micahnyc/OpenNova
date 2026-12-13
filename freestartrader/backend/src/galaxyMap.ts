// The galaxy map: a small 3D map of the real stars around the player's ship, opened like
// a hologram when plotting a jump (see notes/galaxy-map.md). It rides on the ship's node
// but keeps the zone's ecliptic axes, so its directions match the sky around it. The
// system the ship is in sits at the ship.
//
// Its stars are a RenderableStars node reading a star file the backend writes: the
// systems within jump range of those visited. An arrow points to the galactic centre.

import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { type EngineConnection, firstReturn } from '@common/backend';
import {
  DefaultGalaxy, GalacticCentreDirection, type GalaxySettings, LightYearsPerParsec,
  revealedSystems, type StarSystem,
} from '@freestartrader/shared';

/** OpenSpace's parsec, metres (its distanceconstants.h). */
const ParsecMetres = 3.08567756e16;
/** The Sun's absolute magnitude; OpenSpace's star shader uses the same value. */
const SunAbsMagnitude = 4.83;
/**
 * Reddest colour index the map uses. OpenSpace's star colour map turns magenta past
 * this, which would show the coolest red dwarfs as purple.
 */
const MaxBv = 1.8;
/** The interface's amber (--amber in style.css). */
const Amber = [1, 0.671, 0.18];

/** Where star files go. OpenSpace reads them from here, on the same computer. */
const StarFileDir = path.join(os.tmpdir(), 'freestartrader', 'galaxymap');

export class GalaxyMap {
  private readonly settings: GalaxySettings;
  private open = false;
  /** Node ids; all start with the scene's prefix, so a resync removes them too. */
  private readonly nodes: { map: string; stars: string; centre: string; arrow: string };
  /** The star file the map shows, once written. */
  private file: string | null = null;
  private textures: { colorMap: string; glare: string; core: string } | null = null;

  constructor(
    private readonly engine: EngineConnection,
    private readonly systems: readonly StarSystem[],
    settings: GalaxySettings | undefined,
    prefix: string,
  ) {
    this.settings = settings ?? DefaultGalaxy;
    this.nodes = {
      map: `${prefix}GalaxyMap`,
      stars: `${prefix}GalaxyMapStars`,
      centre: `${prefix}GalaxyMapCentre`,
      arrow: `${prefix}GalaxyMapArrow`,
    };
  }

  get isOpen(): boolean {
    return this.open;
  }

  /**
   * Adds the map's nodes to the ship's node; they go when it does, so call this whenever
   * the ship is added. With GameEngine the map undoes the ship's turn every frame;
   * without it the map is turned once, by `heading`, and updateHeading() keeps it turned.
   */
  async add(
    shipNode: string, engineFlight: boolean, heading: number,
    visited: readonly string[], current: string,
  ): Promise<void> {
    this.textures ??= await this.starTextures();
    if (!this.textures) {
      console.warn('Galaxy map: no Stars node to borrow star textures from; no map');
      return;
    }
    this.file = await this.writeStarFile(visited, current);
    const rotation = engineFlight
      ? { Type: 'BodyRotation', Body: shipNode, Inverse: true }
      : { Type: 'StaticRotation', Rotation: [0, 0, -heading] };
    const { mapScale, mapStarSize, jumpRange } = this.settings;
    const radius = jumpRange * mapScale;
    const hidden = { Path: '/Free Star Trader/Galaxy map', Hidden: true };

    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: this.nodes.map,
      Parent: shipNode,
      Transform: { Rotation: rotation },
      GUI: { Name: 'Galaxy map', ...hidden },
    }]);
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: this.nodes.stars,
      Parent: this.nodes.map,
      // The star file is in parsecs, which RenderableStars turns into metres.
      Transform: {
        Scale: { Type: 'StaticScale', Scale: (mapScale * LightYearsPerParsec) / ParsecMetres },
      },
      Renderable: {
        Type: 'RenderableStars',
        Enabled: this.open,
        File: this.file,
        ColorMap: this.textures.colorMap,
        // Like OpenSpace's own star field, but sized from absolute magnitude alone, in
        // metres on the map: (35 - M) * 10^(exponent + 8.5).
        Core: { Texture: this.textures.core, Multiplier: 15, Gamma: 1.66, Scale: 0.18 },
        Glare: { Texture: this.textures.glare, Multiplier: 0.65 },
        SizeComposition: 'Abs Magnitude',
        MagnitudeExponent: Math.log10(mapStarSize / (35 - SunAbsMagnitude)) - 8.5,
        DataMapping: { Bv: 'colorb_v', Luminance: 'lum', AbsoluteMagnitude: 'absmag' },
      },
      GUI: { Name: 'Galaxy map stars', ...hidden },
    }]);
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: this.nodes.centre,
      Parent: this.nodes.map,
      Transform: {
        Translation: {
          Type: 'StaticTranslation',
          Position: GalacticCentreDirection.map((v) => v * radius * 1.6),
        },
      },
      GUI: { Name: 'Galactic centre direction', ...hidden },
    }]);
    // From the edge of jump range outward, toward the galactic centre.
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: this.nodes.arrow,
      Parent: this.nodes.map,
      Renderable: {
        Type: 'RenderableNodeArrow',
        Enabled: this.open,
        StartNode: this.nodes.map,
        EndNode: this.nodes.centre,
        Color: Amber,
        Offset: radius,
        UseRelativeOffset: false,
        Length: radius * 0.5,
        UseRelativeLength: false,
        Width: radius * 0.02,
        PerformShading: false,
      },
      GUI: { Name: 'Galactic centre arrow', ...hidden },
    }]);
  }

  setOpen(open: boolean): void {
    this.open = open;
    this.set(`Scene.${this.nodes.stars}.Renderable.Enabled`, open);
    this.set(`Scene.${this.nodes.arrow}.Renderable.Enabled`, open);
  }

  /** Without GameEngine: keeps the map on the zone's axes as the ship turns. */
  updateHeading(heading: number, seconds: number): void {
    this.engine.call('openspace.setPropertyValueSingle', [
      `Scene.${this.nodes.map}.Rotation.Rotation`, [0, 0, -heading], seconds,
    ]).catch(() => {});
  }

  /** Shows the systems revealed by `visited`, centred on `current`. */
  async update(visited: readonly string[], current: string): Promise<void> {
    const file = await this.writeStarFile(visited, current);
    if (file === this.file) return;
    this.file = file;
    this.set(`Scene.${this.nodes.stars}.Renderable.File`, file);
  }

  /**
   * Writes the revealed systems as a star file for RenderableStars and returns its path.
   * Named by its contents: OpenSpace caches the files it has read, by name.
   */
  private async writeStarFile(visited: readonly string[], current: string): Promise<string> {
    const centre = this.systems.find((s) => s.id === current);
    if (!centre) throw new Error(`Unknown star system "${current}"`);
    const shown = revealedSystems(this.systems, visited, this.settings.jumpRange);
    const lines = ['x,y,z,colorb_v,lum,absmag'];
    for (const s of shown) {
      const [x, y, z] = s.position.map((v, i) => (v - centre.position[i]!) / LightYearsPerParsec);
      const lum = 10 ** ((SunAbsMagnitude - s.absoluteMagnitude) / 2.5);
      lines.push([x, y, z, Math.min(s.bv, MaxBv), lum, s.absoluteMagnitude].map((v) => +v!.toFixed(5)).join(','));
    }
    const text = `${lines.join('\n')}\n`;
    const hash = createHash('sha1').update(text).digest('hex').slice(0, 12);
    const file = path.join(StarFileDir, `map-${hash}.csv`);
    await mkdir(StarFileDir, { recursive: true });
    await writeFile(file, text);
    return file;
  }

  /** The colour map and textures of OpenSpace's own star field, so the map's look alike. */
  private async starTextures(): Promise<GalaxyMap['textures']> {
    const value = async (uri: string): Promise<string | null> => {
      const v = await this.engine
        .call('openspace.propertyValue', [uri], { returnValue: true })
        .then(firstReturn, () => null);
      return typeof v === 'string' && v !== '' ? v : null;
    };
    const colorMap = await value('Scene.Stars.Renderable.ColorMap');
    const glare = await value('Scene.Stars.Renderable.Glare.Texture');
    const core = await value('Scene.Stars.Renderable.Core.Texture');
    return colorMap && glare && core ? { colorMap, glare, core } : null;
  }

  private set(uri: string, value: unknown): void {
    this.engine.call('openspace.setPropertyValueSingle', [uri, value]).catch(() => {});
  }
}
