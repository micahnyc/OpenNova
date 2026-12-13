// The galaxy map: a small 3D map of the real stars around the player's ship, opened like
// a hologram when plotting a jump (see notes/galaxy-map.md). It rides beside the ship
// (scene.ts) but keeps the zone's ecliptic axes, so its directions match the sky around
// it. The system the ship is in sits at the map's centre.
//
// Its stars are a RenderableStars node reading a star file the backend writes: the
// systems within jump range of those visited. The system picked to jump to has a marker
// (GameEngine's RenderableScreenMarker), which points the way when it's off screen.

import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { type EngineConnection, firstReturn } from '@common/backend';
import {
  DefaultGalaxy, type GalaxySettings, LightYearsPerParsec,
  revealedSystems, type StarSystem,
} from '@freestartrader/shared';
// The reddest colour index drawn: OpenSpace's colour map turns red dwarfs purple past it.
import { MaxBv } from './starSystemNodes.js';

/** OpenSpace's parsec, metres (its distanceconstants.h). */
const ParsecMetres = 3.08567756e16;
/** The Sun's absolute magnitude; OpenSpace's star shader uses the same value. */
const SunAbsMagnitude = 4.83;

/** Where star files go. OpenSpace reads them from here, on the same computer. */
const StarFileDir = path.join(os.tmpdir(), 'freestartrader', 'galaxymap');

export class GalaxyMap {
  private readonly settings: GalaxySettings;
  private open = false;
  /** Node ids; all start with the scene's prefix, so a resync removes them too. */
  private readonly nodes: { map: string; stars: string; marker: string };
  /** The star file the map shows, once written. */
  private file: string | null = null;
  private textures: { colorMap: string; glare: string; core: string } | null = null;
  /** The system the map is centred on, and the one picked on it. */
  private current = 'sol';
  private selected: string | null = null;
  /** The map's nodes are in the scene, and GameEngine's marker can be drawn. */
  private added = false;
  private markers = false;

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
      marker: `${prefix}GalaxyMapMarker`,
    };
  }

  get isOpen(): boolean {
    return this.open;
  }

  /**
   * Adds the map's nodes under `frame`, a node beside the ship on the zone's axes; they
   * go when the ship does, so call this whenever the ship is added.
   */
  async add(
    frame: string, engineFlight: boolean, visited: readonly string[], current: string,
  ): Promise<void> {
    this.added = false;
    this.markers = engineFlight;
    this.textures ??= await this.starTextures();
    if (!this.textures) {
      console.warn('Galaxy map: no Stars node to borrow star textures from; no map');
      return;
    }
    this.current = current;
    this.file = await this.writeStarFile(visited, current);
    const { mapScale, mapStarSize } = this.settings;
    const hidden = { Path: '/Free Star Trader/Galaxy map', Hidden: true };

    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: this.nodes.map,
      Parent: frame,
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
    this.added = true;
    await this.addMarker();
  }

  setOpen(open: boolean): void {
    this.open = open;
    this.set(`Scene.${this.nodes.stars}.Renderable.Enabled`, open);
    if (this.selected) this.set(`Scene.${this.nodes.marker}.Renderable.Enabled`, open);
  }

  /** Marks a system on the map, or none. */
  async select(system: string | null): Promise<void> {
    if (system === this.selected) return;
    this.selected = system;
    if (!this.added) return;
    if (this.markers) {
      // Sent before the new marker, in order, on the same connection.
      this.engine.runScript(
        `if openspace.hasSceneGraphNode("${this.nodes.marker}") then `
        + `openspace.removeSceneGraphNode("${this.nodes.marker}") end`,
      );
    }
    await this.addMarker();
  }

  /** The marker on the picked system, if any; GameEngine only. */
  private async addMarker(): Promise<void> {
    const centre = this.systems.find((s) => s.id === this.current);
    const picked = this.systems.find((s) => s.id === this.selected);
    if (!this.markers || !centre || !picked) return;
    const { mapScale } = this.settings;
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: this.nodes.marker,
      Parent: this.nodes.map,
      Transform: {
        Translation: {
          Type: 'StaticTranslation',
          Position: picked.position.map((v, i) => (v - centre.position[i]!) * mapScale),
        },
      },
      Renderable: {
        Type: 'RenderableScreenMarker',
        Enabled: this.open,
        // The interface's amber (--amber in style.css), as on the stations.
        Color: [1, 0.671, 0.18],
      },
      GUI: { Name: 'Galaxy map marker', Path: '/Free Star Trader/Galaxy map', Hidden: true },
    }]);
  }

  /**
   * The star field's colour map and textures, borrowed from OpenSpace's own (the Stars
   * node), or null without it.
   */
  async starLook(): Promise<GalaxyMap['textures']> {
    this.textures ??= await this.starTextures();
    return this.textures;
  }


  /** Shows the systems revealed by `visited`, centred on `current`. */
  async update(visited: readonly string[], current: string): Promise<void> {
    this.current = current;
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
    return this.writeFile('map', `${lines.join('\n')}\n`);
  }

  /** Writes a star file named by its contents, since OpenSpace caches them by name. */
  private async writeFile(kind: string, text: string): Promise<string> {
    const hash = createHash('sha1').update(text).digest('hex').slice(0, 12);
    const file = path.join(StarFileDir, `${kind}-${hash}.csv`);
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
