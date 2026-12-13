// OpenSpace's star catalogue: the stars of its star field (the Scene.Stars node), read
// from the SPECK file the field loads. The catalogue's licence doesn't let us ship a copy,
// so the game reads OpenSpace's own while it runs, and the systems below exist only with
// OpenSpace.
//
// Two uses. The stars near the Sun that have no known planets become star systems too, so
// a jump can go to Sirius or Barnard's Star. And in another system, where we draw its
// star ourselves, the field's copy of that star is a few thousand AU or more away (the
// catalogues disagree a little on positions), so the player would see two suns. On
// arrival this hides the field's copy with the StarFade property, an OpenSpace patch of
// ours (engine/patches), and shows it again on leaving.

import { type EngineConnection, firstReturn } from '@common/backend';
import {
  absoluteMagnitudeOf, EclipticToGalactic, galacticMetres, LightYearsPerParsec,
  radiusFromLuminosity, type StarSystem, systemId, temperatureFromBv,
} from '@freestartrader/shared';
import { readFile } from 'node:fs/promises';

const MetresPerParsec = 3.0856775814913673e16;
/** The B-V range OpenSpace's star colour map covers. */
const MinBv = -0.4;
const MaxBv = 2.0;

/**
 * How a catalogue star counts as a system's star. The catalogues agree on the direction
 * to a star within seconds of arc, but less on its distance, the more so the farther away
 * it is. They give positions some decades apart, though, and nearby stars move fast
 * across the sky: Barnard's Star by more than 2 minutes of arc in 15 years. So nearer
 * stars may be farther off: up to `motion` divided by their distance in parsecs, about
 * how far a star at 300 km/s moves in 25 years.
 */
export const Match = { maxArcsec: 120, motion: 1600, minDistanceRatio: 0.7, maxDistanceRatio: 1.4 };

/** A SPECK file's entries, in file order: the order of OpenSpace's catalogue indices. */
export interface Speck {
  /** Parsecs from the Sun on the galactic axes, three numbers per entry. */
  positions: Float64Array;
  /** Each data column named by a `datavar` line, one number per entry. */
  columns: Map<string, Float64Array>;
  /** Each entry's comment: the text after its `#`, or ''. */
  comments: string[];
}

export function readSpeck(text: string): Speck {
  const names: string[] = [];
  const rows: number[][] = [];
  const comments: string[] = [];
  for (const line of text.split('\n')) {
    const s = line.trim();
    const datavar = /^datavar\s+(\d+)\s+(\S+)/.exec(s);
    if (datavar) names[Number(datavar[1])] = datavar[2]!;
    if (!/^[-+.\d]/.test(s)) continue;
    const hash = s.indexOf('#');
    const v = (hash < 0 ? s : s.slice(0, hash)).trim().split(/\s+/).map(Number);
    if (v.length < 3 || v.slice(0, 3).some((n) => !Number.isFinite(n))) continue;
    rows.push(v);
    comments.push(hash < 0 ? '' : s.slice(hash + 1).trim());
  }
  const positions = new Float64Array(rows.length * 3);
  rows.forEach((v, i) => positions.set(v.slice(0, 3), i * 3));
  const columns = new Map<string, Float64Array>();
  names.forEach((name, c) => {
    if (name) columns.set(name, Float64Array.from(rows, (v) => v[3 + c] ?? NaN));
  });
  return { positions, columns, comments };
}

/**
 * The index of the entry in the direction of `target` (parsecs from the Sun), at about
 * its distance, or null if there's none.
 */
export function matchingEntry(
  positions: Float64Array, target: readonly [number, number, number], match = Match,
): number | null {
  const distance = Math.hypot(target[0], target[1], target[2]);
  if (distance === 0) return null;
  const arcsec = Math.max(match.maxArcsec, match.motion / distance);
  const minCos = Math.cos((arcsec / 3600) * (Math.PI / 180));
  let best: number | null = null;
  let bestCos = minCos;
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const x = positions[i]!, y = positions[i + 1]!, z = positions[i + 2]!;
    // Not Math.hypot, which is several times slower: this runs millions of times.
    const d = Math.sqrt(x * x + y * y + z * z);
    if (d < distance * match.minDistanceRatio || d > distance * match.maxDistanceRatio) continue;
    const cos = (x * target[0] + y * target[1] + z * target[2]) / (d * distance);
    if (cos >= bestCos) { bestCos = cos; best = i / 3; }
  }
  return best;
}

/** Catalogue designations, as the comments write them, that aren't a star's own name. */
const Designation = /\d|^\*\*|^[a-z]{2,3} [A-Z][a-z]{2}\b/;

/**
 * A star's name from its catalogue comment, such as "HIP_32349 | 32349 | HD  48915; HD
 * 48915A | ... | alf CMa; alf CMa A | 9 CMa | Sirius": its proper name, which comes last,
 * else its Gliese, HD or Hipparcos number. Null for none of those.
 */
export function catalogueName(comment: string): string | null {
  const names = comment.split('|').map((field) => field.split(';')[0]!.trim().replace(/\s+/g, ' '));
  const last = names.at(-1);
  if (last && !Designation.test(last)) return last;
  for (const prefix of ['GJ ', 'HD ']) {
    const name = names.find((n) => n.startsWith(prefix));
    if (name) return name;
  }
  const hip = names.find((n) => /^HIP_\d+$/.test(n));
  return hip ? hip.replace('_', ' ') : null;
}

/** Galactic axes to the ecliptic ones the game's positions use: the transpose. */
function eclipticFromGalactic(g: readonly number[]): [number, number, number] {
  const m = EclipticToGalactic;
  return [0, 1, 2].map((c) => m[0]![c]! * g[0]! + m[1]![c]! * g[1]! + m[2]![c]! * g[2]!) as [number, number, number];
}

/**
 * Notes each of `systems` that has a catalogue entry (catalogueIndex), and returns the
 * other catalogue stars within `maxLy` light years as systems without planets. A star
 * whose name gives an id already taken is left out.
 */
export function catalogueSystems(
  speck: Speck, systems: readonly StarSystem[], maxLy: number,
): StarSystem[] {
  const { positions, columns, comments } = speck;
  const count = positions.length / 3;
  // Only entries the systems could match, or near enough to become systems.
  const maxPc = (maxLy / LightYearsPerParsec) * Match.maxDistanceRatio;
  const near: number[] = [];
  for (let i = 0; i < count; i++) {
    const d = Math.hypot(positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!);
    if (d > 0 && d <= maxPc) near.push(i);
  }
  const nearPositions = new Float64Array(near.length * 3);
  near.forEach((i, n) => nearPositions.set(positions.subarray(i * 3, i * 3 + 3), n * 3));

  // A system's star by its Hipparcos number where both know it (the catalogue's comments
  // start with it), else by where it is.
  const byHip = new Map<number, number>();
  comments.forEach((comment, i) => {
    const hip = /^HIP_(\d+)\b/.exec(comment)?.[1];
    if (hip) byHip.set(Number(hip), i);
  });
  const taken = new Set<number>();
  const ids = new Set(systems.map((s) => s.id));
  for (const system of systems) {
    if (system.id === 'sol') continue;
    let index = system.hip === undefined ? undefined : byHip.get(system.hip);
    if (index === undefined) {
      const target = galacticMetres(system).map((v) => v / MetresPerParsec) as [number, number, number];
      const n = matchingEntry(nearPositions, target);
      if (n !== null) index = near[n]!;
    }
    if (index === undefined) continue;
    system.catalogueIndex = index;
    taken.add(index);
  }

  const colour = columns.get('color');
  const lum = columns.get('lum');
  const absmag = columns.get('absmag');
  const added: StarSystem[] = [];
  for (const i of near) {
    if (taken.has(i)) continue;
    const g = positions.subarray(i * 3, i * 3 + 3);
    const distance = Math.hypot(g[0]!, g[1]!, g[2]!) * LightYearsPerParsec;
    if (distance > maxLy) continue;
    const name = catalogueName(comments[i]!);
    const id = name && systemId(name);
    if (!name || !id || ids.has(id)) continue;
    const bv = Math.min(MaxBv, Math.max(MinBv, Number.isFinite(colour?.[i]) ? colour![i]! : 0.65));
    const temperature = temperatureFromBv(bv);
    // Total light where the catalogue has it, else visible light.
    const magnitude = (lum?.[i] ?? 0) > 0 ? absoluteMagnitudeOf(lum![i]!) : absmag?.[i];
    if (magnitude === undefined || !Number.isFinite(magnitude)) continue;
    const luminosity = 10 ** ((absoluteMagnitudeOf(1) - magnitude) / 2.5);
    ids.add(id);
    added.push({
      id,
      name,
      position: eclipticFromGalactic(Array.from(g, (v) => v * LightYearsPerParsec)),
      distance,
      spectralType: null,
      temperature,
      absoluteMagnitude: magnitude,
      bv,
      radius: radiusFromLuminosity(luminosity, temperature),
      planets: [],
      catalogueIndex: i,
    });
  }
  return added;
}

/** OpenSpace's star catalogue, read once it's connected. */
export class StarCatalogue {
  private loaded: Promise<void> | null = null;
  /** Counts calls to enter, so a slow one can't undo a later one. */
  private calls = 0;

  constructor(private readonly engine: EngineConnection) {}

  /**
   * The first time: adds the catalogue's stars within `maxLy` light years to `systems`,
   * which stays nearest first, and notes the catalogue entries of those already there.
   * Without OpenSpace's catalogue, leaves them as they are.
   */
  addSystems(systems: StarSystem[], maxLy: number): Promise<void> {
    return this.loaded ??= this.read().then((speck) => {
      if (!speck) {
        console.warn('Star catalogue: OpenSpace has none to read; only systems with planets');
        return;
      }
      systems.push(...catalogueSystems(speck, systems, maxLy));
      systems.sort((a, b) => a.distance - b.distance);
    });
  }

  /** Hides the star field's copy of `system`'s star; shows every star for Sol or null. */
  enter(system: StarSystem | null): void {
    const call = ++this.calls;
    const index = system?.catalogueIndex;
    void this.loaded?.then(() => {
      if (call !== this.calls) return;
      this.engine
        .call('openspace.setPropertyValueSingle', [
          'Scene.Stars.Renderable.StarFade', index === undefined ? '' : `${index}:0`,
        ])
        .catch(() => {});
    });
  }

  /** The star field's catalogue; null if OpenSpace has none or it can't be read. */
  private async read(): Promise<Speck | null> {
    const file = await this.engine
      .call('openspace.propertyValue', ['Scene.Stars.Renderable.SpeckFile'], { returnValue: true })
      .then(firstReturn, () => null);
    if (typeof file !== 'string' || file === '') return null;
    const text = await readFile(file, 'utf8').catch(() => null);
    return text === null ? null : readSpeck(text);
  }
}
