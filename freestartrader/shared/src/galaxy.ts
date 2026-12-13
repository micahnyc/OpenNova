// The galaxy: real star systems, from the known exoplanets in data/exoplanets.csv (see
// notes/galaxy-map.md). A ship jumps from system to system, up to its jump range, and
// the galaxy map shows the systems within range of those the player has visited.
//
// Positions are in light years from the Sun, along the J2000 ecliptic axes: the frame
// the zones' anchor nodes use in OpenSpace (common/assets/solarsystem/frames.asset).

export const LightYearsPerParsec = 3.261563777;

/** J2000 obliquity of the ecliptic, degrees; frames.asset uses the same value. */
const ObliquityDeg = 23.4392911;

/** The Sun's values, for Sol and as fallbacks. */
const Sun = { temperature: 5772, absoluteMagnitude: 4.83 };

export interface StarSystem {
  /** Made from the host star's name: lowercase, dashes for anything else. "sol" for ours. */
  id: string;
  name: string;
  /** Light years from the Sun, ecliptic axes. */
  position: [number, number, number];
  /** Light years from the Sun. */
  distance: number;
  /** Spectral type as catalogued, such as "M5.5 V", if known. */
  spectralType: string | null;
  /** The star's surface temperature, kelvin, if known. */
  temperature: number | null;
  /**
   * Absolute magnitude: how bright the star is from 10 parsecs. From its total light
   * where known (bolometric), which makes red dwarfs brighter than in visible light.
   */
  absoluteMagnitude: number;
  /** Colour index, from the temperature; what OpenSpace's star colours go by. */
  bv: number;
  /** Planet names, in catalogue order. */
  planets: string[];
}

/** data/game.json "galaxy". */
export interface GalaxySettings {
  /** The farthest a ship can jump, light years. */
  jumpRange: number;
  /** Galaxy map: metres per light year on the map. */
  mapScale: number;
  /** Galaxy map: drawn size of a Sun-like star, metres. */
  mapStarSize: number;
}

export const DefaultGalaxy: GalaxySettings = {
  jumpRange: 25, mapScale: 4, mapStarSize: 10,
};

/** Direction of the galactic centre, ecliptic axes (galactic +x; see frames.asset). */
export const GalacticCentreDirection: [number, number, number] =
  [-0.05487554, -0.9938214, -0.09647644];

export function systemId(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Ecliptic position, light years, from right ascension and declination (degrees). */
export function eclipticPosition(
  raDeg: number, decDeg: number, distanceLy: number,
): [number, number, number] {
  const rad = Math.PI / 180;
  const ra = raDeg * rad;
  const dec = decDeg * rad;
  const e = ObliquityDeg * rad;
  const x = Math.cos(dec) * Math.cos(ra);
  const y = Math.cos(dec) * Math.sin(ra);
  const z = Math.sin(dec);
  return [
    distanceLy * x,
    distanceLy * (Math.cos(e) * y + Math.sin(e) * z),
    distanceLy * (-Math.sin(e) * y + Math.cos(e) * z),
  ];
}

/**
 * B-V colour index for a temperature, inverting the formula OpenSpace's star shader uses
 * to turn B-V into kelvin (Ballesteros 2012), so stars come out the colour they should.
 */
export function bvFromTemperature(kelvin: number): number {
  // T = 4600 (1/(x + 1.7) + 1/(x + 0.62)), x = 0.92 B-V: a quadratic in x.
  const k = kelvin / 4600;
  const b = 2.32 * k - 2;
  const c = 1.054 * k - 2.32;
  const x = (-b + Math.sqrt(b * b - 4 * k * c)) / (2 * k);
  return x / 0.92;
}

/** Splits CSV text into rows of fields; handles quoted fields with commas and quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    }
    else field += ch;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const Sol: StarSystem = {
  id: 'sol',
  name: 'Sol',
  position: [0, 0, 0],
  distance: 0,
  spectralType: 'G2 V',
  temperature: Sun.temperature,
  absoluteMagnitude: Sun.absoluteMagnitude,
  bv: bvFromTemperature(Sun.temperature),
  planets: ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'],
};

/**
 * The star systems in the NASA Exoplanet Archive table that
 * freestartrader/scripts/exoplanets/fetch-exoplanets.mjs writes (one row per planet),
 * plus Sol. Nearest first.
 */
export function systemsFromExoplanetCsv(text: string): StarSystem[] {
  const [header, ...rows] = parseCsv(text).filter((r) => r.length > 1);
  if (!header) throw new Error('The exoplanet table is empty');
  const column = (name: string): number => {
    const i = header.indexOf(name);
    if (i < 0) throw new Error(`The exoplanet table has no "${name}" column`);
    return i;
  };
  const c = {
    host: column('hostname'), ra: column('ra'), dec: column('dec'), dist: column('sy_dist'),
    spec: column('st_spectype'), teff: column('st_teff'), rad: column('st_rad'),
    lum: column('st_lum'), vmag: column('sy_vmag'), planet: column('pl_name'),
  };
  const num = (row: string[], i: number): number | null => {
    const v = row[i];
    if (v === undefined || v.trim() === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  const systems = new Map<string, StarSystem>([[Sol.id, Sol]]);
  for (const row of rows) {
    const name = row[c.host]!;
    const id = systemId(name);
    const existing = systems.get(id);
    if (existing) {
      if (existing.name !== name) {
        throw new Error(`"${name}" and "${existing.name}" would share the id "${id}"`);
      }
      existing.planets.push(row[c.planet]!);
      continue;
    }
    const ra = num(row, c.ra);
    const dec = num(row, c.dec);
    const parsecs = num(row, c.dist);
    if (ra === null || dec === null || parsecs === null) continue;
    const distance = parsecs * LightYearsPerParsec;
    const temperature = num(row, c.teff);
    systems.set(id, {
      id,
      name,
      position: eclipticPosition(ra, dec, distance),
      distance,
      spectralType: row[c.spec] || null,
      temperature,
      absoluteMagnitude: absoluteMagnitude(
        num(row, c.lum), num(row, c.rad), temperature, num(row, c.vmag), parsecs,
      ),
      bv: bvFromTemperature(temperature ?? Sun.temperature),
      planets: [row[c.planet]!],
    });
  }
  return [...systems.values()].sort((a, b) => a.distance - b.distance);
}

/**
 * From the star's luminosity (log10 of the Sun's), else its radius and temperature,
 * else its apparent magnitude and distance; else the Sun's.
 */
function absoluteMagnitude(
  logLum: number | null, radius: number | null, kelvin: number | null,
  vmag: number | null, parsecs: number,
): number {
  if (logLum !== null) return Sun.absoluteMagnitude - 2.5 * logLum;
  if (radius !== null && kelvin !== null) {
    const lum = radius * radius * (kelvin / Sun.temperature) ** 4;
    return Sun.absoluteMagnitude - 2.5 * Math.log10(lum);
  }
  if (vmag !== null && parsecs > 0) return vmag - 5 * Math.log10(parsecs / 10);
  return Sun.absoluteMagnitude;
}

/** Light years between two systems. */
export function lightYearsBetween(a: StarSystem, b: StarSystem): number {
  return Math.hypot(
    a.position[0] - b.position[0], a.position[1] - b.position[1], a.position[2] - b.position[2],
  );
}

/** Systems other than `from` within `range` light years of it, nearest first. */
export function systemsInRange(
  systems: readonly StarSystem[], from: StarSystem, range: number,
): StarSystem[] {
  return systems
    .filter((s) => s !== from && lightYearsBetween(s, from) <= range)
    .sort((a, b) => lightYearsBetween(a, from) - lightYearsBetween(b, from));
}

/**
 * What the galaxy map shows: the visited systems, and every system within `range` of
 * one of them. In the order of `systems`.
 */
export function revealedSystems(
  systems: readonly StarSystem[], visited: readonly string[], range: number,
): StarSystem[] {
  const seen = systems.filter((s) => visited.includes(s.id));
  return systems.filter((s) =>
    seen.some((v) => v === s || lightYearsBetween(v, s) <= range));
}
