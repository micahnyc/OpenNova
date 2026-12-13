// The galaxy: real star systems, from the known exoplanets in data/exoplanets.csv (see
// notes/galaxy-map.md) and, with OpenSpace, the other nearby stars in its star catalogue
// (starCatalogue.ts in the backend). A ship jumps from system to system, up to its jump
// range, and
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
  /** The star's radius in Suns, if known. */
  radius: number | null;
  /** In catalogue order; none for a star from OpenSpace's catalogue. */
  planets: Planet[];
  /** The star's number in the Hipparcos catalogue, if it has one. */
  hip?: number;
  /**
   * The star's entry in OpenSpace's star catalogue (the Scene.Stars node), counted in
   * file order, once the backend has read the catalogue and found the star in it.
   */
  catalogueIndex?: number;
}

/** A known planet, as the exoplanet archive has it; null where it doesn't know. */
export interface Planet {
  name: string;
  /** "b", "c" and so on: the planet's id within its system. */
  letter: string;
  /** Earth radii. */
  radius: number | null;
  /** Orbit: days, astronomical units, and degrees from the plane of the sky. */
  period: number | null;
  semiMajorAxis: number | null;
  eccentricity: number | null;
  inclination: number | null;
}

/** data/game.json "galaxy". */
export interface GalaxySettings {
  /** The farthest a ship can jump, light years. */
  jumpRange: number;
  /** Galaxy map: metres per light year on the map. */
  mapScale: number;
  /** Galaxy map: drawn size of a Sun-like star, metres. */
  mapStarSize: number;
  /** Both maps, overhead: metres from the ship to their centre, east (right on screen). */
  mapOffset?: number;
  /** Both maps, behind the ship: metres ahead of the ship and off its right side. */
  mapChaseOffset?: [number, number];
  /** System map: metres from the star to the farthest place to jump to. */
  systemMapRadius?: number;
  /** System map: drawn size of a planet, metres (stars twice that). */
  systemMapBodySize?: number;
  /**
   * Stars in OpenSpace's catalogue within this many light years of the Sun are systems
   * too, besides those with known planets. Only with OpenSpace, which has the catalogue.
   */
  catalogueDistance?: number;
}

export const DefaultGalaxy: Required<GalaxySettings> = {
  jumpRange: 25, mapScale: 4, mapStarSize: 10, mapOffset: 150, mapChaseOffset: [90, 70],
  systemMapRadius: 60,
  systemMapBodySize: 3,
  catalogueDistance: 500,
};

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

/** Temperature, kelvin, for a B-V colour index: the formula OpenSpace's star shader uses. */
export function temperatureFromBv(bv: number): number {
  const x = 0.92 * bv;
  return 4600 * (1 / (x + 1.7) + 1 / (x + 0.62));
}

/** A star's radius, in Suns, from its luminosity (Suns) and temperature (kelvin). */
export function radiusFromLuminosity(luminosity: number, kelvin: number): number {
  return Math.sqrt(luminosity) / (kelvin / Sun.temperature) ** 2;
}

/** Absolute magnitude for a luminosity in Suns. */
export function absoluteMagnitudeOf(luminosity: number): number {
  return Sun.absoluteMagnitude - 2.5 * Math.log10(luminosity);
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
  radius: 1,
  // The Sol system's planets are OpenSpace's own; only their names are needed here.
  planets: ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
    .map((name) => ({
      name, letter: name.toLowerCase(), radius: null, period: null, semiMajorAxis: null,
      eccentricity: null, inclination: null,
    })),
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
    letter: column('pl_letter'), period: column('pl_orbper'), smax: column('pl_orbsmax'), ecc: column('pl_orbeccen'),
    incl: column('pl_orbincl'), prad: column('pl_rade'),
  };
  // Optional: older tables don't have it.
  const hipColumn = header.indexOf('hip_name');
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
    const planet: Planet = {
      name: row[c.planet]!,
      letter: row[c.letter]!,
      radius: num(row, c.prad),
      period: num(row, c.period),
      semiMajorAxis: num(row, c.smax),
      eccentricity: num(row, c.ecc),
      inclination: num(row, c.incl),
    };
    if (existing) {
      if (existing.name !== name) {
        throw new Error(`"${name}" and "${existing.name}" would share the id "${id}"`);
      }
      existing.planets.push(planet);
      continue;
    }
    const ra = num(row, c.ra);
    const dec = num(row, c.dec);
    const parsecs = num(row, c.dist);
    if (ra === null || dec === null || parsecs === null) continue;
    const distance = parsecs * LightYearsPerParsec;
    const temperature = num(row, c.teff);
    const hip = /^HIP (\d+)$/.exec(row[hipColumn] ?? '')?.[1];
    systems.set(id, {
      id,
      name,
      ...(hip ? { hip: Number(hip) } : {}),
      position: eclipticPosition(ra, dec, distance),
      distance,
      spectralType: row[c.spec] || null,
      temperature,
      absoluteMagnitude: absoluteMagnitude(
        num(row, c.lum), num(row, c.rad), temperature, num(row, c.vmag), parsecs,
      ),
      bv: bvFromTemperature(temperature ?? Sun.temperature),
      radius: num(row, c.rad),
      planets: [planet],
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

// ---- Travel between systems ----

/** Metres in a light year (IAU), and in an astronomical unit. */
export const MetresPerLightYear = 9.4607304725808e15;
export const MetresPerAu = 1.495978707e11;

/**
 * J2000 ecliptic to galactic, row by row: OpenSpace's world frame is galactic. The same
 * matrix as EclipticToGalactic in common/assets/solarsystem/frames.asset, which lists
 * it column by column.
 */
export const EclipticToGalactic: readonly (readonly [number, number, number])[] = [
  [-0.05487554, -0.9938214, -0.09647644],
  [0.4941095, -0.1109906, 0.8622859],
  [-0.8676661, -0.0003515167, 0.4971472],
];

/** A system's position in OpenSpace's world frame (galactic), metres from the Sun. */
export function galacticMetres(system: StarSystem): [number, number, number] {
  const p = system.position.map((v) => v * MetresPerLightYear);
  const [r0, r1, r2] = EclipticToGalactic as [number, number, number][];
  const dot = (r: [number, number, number]) => r[0] * p[0]! + r[1] * p[1]! + r[2] * p[2]!;
  return [dot(r0!), dot(r1!), dot(r2!)];
}

/** The star's luminosity, in Suns, from its absolute magnitude. */
export function luminosity(system: StarSystem): number {
  return 10 ** ((Sun.absoluteMagnitude - system.absoluteMagnitude) / 2.5);
}

/**
 * Systems other than Sol get zones of their own, besides any in data/game.json: one in
 * deep space near the star ("star:" and the system's id), and one round each planet
 * with a known orbit ("planet:", the system's id, ":" and the planet's letter).
 */
export const StarZonePrefix = 'star:';
export const PlanetZonePrefix = 'planet:';

export function starZoneId(system: string): string {
  return `${StarZonePrefix}${system}`;
}

export function planetZoneId(system: string, letter: string): string {
  return `${PlanetZonePrefix}${system}:${letter}`;
}

/** The system, and planet if any, of a zone of the kind above; null for other zones. */
export function generatedZone(zone: string): { system: string; planet: string | null } | null {
  if (zone.startsWith(StarZonePrefix)) return { system: zone.slice(StarZonePrefix.length), planet: null };
  if (!zone.startsWith(PlanetZonePrefix)) return null;
  const rest = zone.slice(PlanetZonePrefix.length);
  const colon = rest.lastIndexOf(':');
  return colon > 0 ? { system: rest.slice(0, colon), planet: rest.slice(colon + 1) } : null;
}

/** Kepler elements, as OpenSpace's KeplerTranslation takes them (but in AU and days). */
export interface Orbit {
  semiMajorAxis: number;
  eccentricity: number;
  /** Degrees. */
  inclination: number;
  ascendingNode: number;
  argumentOfPeriapsis: number;
  meanAnomaly: number;
  /** ISO 8601. */
  epoch: string;
  period: number;
}

/**
 * A planet's orbit, in the frame of the plane of the sky (see orbitFrame in the
 * backend), or null without its size and period. Where the archive doesn't say, the
 * values OpenSpace's exoplanets module uses.
 */
export function planetOrbit(p: Planet): Orbit | null {
  if (p.semiMajorAxis === null || p.period === null) return null;
  const angle = (deg: number) => ((deg % 360) + 360) % 360;
  return {
    semiMajorAxis: p.semiMajorAxis,
    eccentricity: p.eccentricity ?? 0,
    inclination: angle(p.inclination ?? 90),
    ascendingNode: 180,
    argumentOfPeriapsis: 90,
    meanAnomaly: 0,
    epoch: '2009-05-19T07:11:34.080',
    period: p.period,
  };
}

/**
 * How far from its star a deep-space zone is, metres: where the star looks about as
 * bright as the Sun does from Earth (1 AU for a Sun-like star), but never closer than
 * 0.05 AU.
 */
export function deepSpaceDistance(system: StarSystem): number {
  return MetresPerAu * Math.max(0.05, Math.sqrt(luminosity(system)));
}

/** A star system as the UI lists it. */
export interface SystemSummary {
  id: string;
  name: string;
  /** Light years from the system the ship is in. */
  distance: number;
  spectralType: string | null;
  planets: number;
}

/** What the UI is told about the galaxy around the ship. */
export interface GalaxyView {
  /** The system the ship is in. */
  system: SystemSummary;
  /** Systems in jump range, nearest first. */
  inRange: SystemSummary[];
  /** The system picked on the galaxy map, or null. */
  selected: string | null;
  jumpRange: number;
  /** The zones in the ship's system, to jump between on the system map. */
  zones: { id: string; name: string }[];
  /** The zone picked on the system map, or null. */
  selectedZone: string | null;
}

export function systemSummary(system: StarSystem, from: StarSystem): SystemSummary {
  return {
    id: system.id,
    name: system.name,
    distance: lightYearsBetween(system, from),
    spectralType: system.spectralType,
    planets: system.planets.length,
  };
}
