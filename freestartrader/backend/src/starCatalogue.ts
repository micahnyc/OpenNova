// OpenSpace's star field (the Scene.Stars node) holds the stars of our systems as well.
// In another system we draw its star ourselves, and the field's copy of it is a few
// thousand AU or more away (the catalogues disagree a little on positions), so the player
// would see two suns. On arrival this hides the field's copy with the StarFade property, an
// OpenSpace patch of ours (engine/patches), and shows it again on leaving.

import { type EngineConnection, firstReturn } from '@common/backend';
import { galacticMetres, type StarSystem } from '@freestartrader/shared';
import { readFile } from 'node:fs/promises';

const MetresPerParsec = 3.0856775814913673e16;

/**
 * How a catalogue star counts as a system's star. The catalogues agree on the direction
 * to a star within seconds of arc (nearby stars that move fast across the sky up to about
 * a minute), but less on its distance, the more so the farther away it is.
 */
export const Match = { maxArcsec: 120, minDistanceRatio: 0.7, maxDistanceRatio: 1.4 };

/**
 * The positions in a SPECK file, in parsecs, three numbers per entry in file order. That
 * is the order of OpenSpace's catalogue indices.
 */
export function speckPositions(text: string): Float64Array {
  const out: number[] = [];
  for (const line of text.split('\n')) {
    const s = line.trimStart();
    if (!/^[-+.\d]/.test(s)) continue;
    const v = s.split(/\s+/, 3).map(Number);
    if (v.length < 3 || v.some((n) => !Number.isFinite(n))) continue;
    out.push(v[0]!, v[1]!, v[2]!);
  }
  return Float64Array.from(out);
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
  const minCos = Math.cos((match.maxArcsec / 3600) * (Math.PI / 180));
  let best: number | null = null;
  let bestCos = minCos;
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const x = positions[i]!, y = positions[i + 1]!, z = positions[i + 2]!;
    const d = Math.hypot(x, y, z);
    if (d < distance * match.minDistanceRatio || d > distance * match.maxDistanceRatio) continue;
    const cos = (x * target[0] + y * target[1] + z * target[2]) / (d * distance);
    if (cos >= bestCos) { bestCos = cos; best = i / 3; }
  }
  return best;
}

/** Hides the star field's copy of the star of the system the ship is in. */
export class CatalogueStarFade {
  private positions: Promise<Float64Array | null> | null = null;
  private readonly indices = new Map<string, number | null>();
  /** Counts calls to enter, so a slow lookup can't undo a later one. */
  private calls = 0;

  constructor(private readonly engine: EngineConnection) {}

  /** Hides the copy of `system`'s star; shows every star for Sol or null. */
  async enter(system: StarSystem | null): Promise<void> {
    const call = ++this.calls;
    const index = system && system.id !== 'sol' ? await this.indexOf(system) : null;
    if (call !== this.calls) return;
    this.engine
      .call('openspace.setPropertyValueSingle', [
        'Scene.Stars.Renderable.StarFade', index === null ? '' : `${index}:0`,
      ])
      .catch(() => {});
  }

  private async indexOf(system: StarSystem): Promise<number | null> {
    if (!this.indices.has(system.id)) {
      const positions = await (this.positions ??= this.load());
      const target = galacticMetres(system).map((v) => v / MetresPerParsec) as [number, number, number];
      this.indices.set(
        system.id, positions && matchingEntry(positions, target),
      );
    }
    return this.indices.get(system.id) ?? null;
  }

  /** The star field's catalogue, read once; null if OpenSpace has none or it can't be read. */
  private async load(): Promise<Float64Array | null> {
    const file = await this.engine
      .call('openspace.propertyValue', ['Scene.Stars.Renderable.SpeckFile'], { returnValue: true })
      .then(firstReturn, () => null);
    if (typeof file !== 'string' || file === '') return null;
    const text = await readFile(file, 'utf8').catch(() => null);
    return text === null ? null : speckPositions(text);
  }
}
