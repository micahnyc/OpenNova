// The scene graph nodes of a star system other than Sol: its star, made when the ship
// arrives, and a planet, made when the ship first jumps to it. The rest of the system is
// only on the system map (systemMap.ts).
//
// Copied in part from OpenSpace's exoplanets module (modules/exoplanets/scripts/
// systemcreation.lua and exoplanetshelper.cpp), from our own data (data/exoplanets.csv)
// rather than the module's data file, and without its trails, habitable zone, orbit
// uncertainty discs, 1 AU circle or labels. The system sits at the scene's origin (see
// scene.ts), not at its real distance.

import {
  type Orbit, planetNode, planetOrbit, planetZoneNode, type StarSystem,
} from '@freestartrader/shared';

/** Reddest colour index we draw. OpenSpace's star colour map turns magenta past this. */
export const MaxBv = 1.8;

const SolarRadius = 6.957e8;
const EarthRadius = 6.371e6;
const Au = 1.49597871e11;
const SunTeff = 5780.9;
/** J2000 obliquity of the ecliptic, degrees, as in galaxy.ts and frames.asset. */
const ObliquityDeg = 23.4392911;

type Vec3 = [number, number, number];

/** The module's planet colours by size, Earth radii: brown, beige, blue, wine red. */
const SizeColours: [number, Vec3][] = [
  [1.25, [0.32, 0.2, 0.1]],
  [2.0, [1.0, 0.76, 0.65]],
  [6.0, [0.22, 0.49, 0.5]],
  [Infinity, [0.55, 0.34, 0.39]],
];

/** A planet's colour from its size in Earth radii, as the module has it; grey unknown. */
export function planetColour(radius: number | null): Vec3 {
  return radius === null ? [0.6, 0.6, 0.6] : SizeColours.find(([max]) => radius < max)![1];
}

/**
 * A star's colour from a B-V colour map (.cmap: a count, then that many RGBA rows for
 * B-V from -0.4 to 2.0), the way the module picks it.
 */
export function starColour(cmap: string, bv: number): Vec3 {
  const lines = cmap.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const count = Number(lines[0]);
  const rows = lines.slice(1, count + 1);
  const at = Math.round(((Math.min(bv, MaxBv) + 0.4) / 2.4) * (count - 1));
  const row = rows[Math.max(0, Math.min(rows.length - 1, at))];
  const rgb = row?.split(/\s+/).slice(0, 3).map(Number);
  return rgb?.length === 3 && rgb.every(Number.isFinite) ? rgb as Vec3 : [1, 1, 1];
}

const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The frame the archive's orbits are given in, on the ecliptic axes, column by column
 * for OpenSpace: z points from the star at the Sun (so a 90° inclination is edge-on from
 * Earth), x is Earth's north projected onto the plane of the sky. As the module's
 * computeSystemRotation means it; that mixes galactic and equatorial vectors, which we
 * don't copy.
 */
export function orbitFrame(system: StarSystem): number[] {
  const toSun = unit(system.position.map((v) => -v) as Vec3);
  const e = (ObliquityDeg * Math.PI) / 180;
  // The north celestial pole on the ecliptic axes.
  const pole: Vec3 = [0, Math.sin(e), Math.cos(e)];
  const d = dot(pole, toSun);
  const north = unit([pole[0] - d * toSun[0], pole[1] - d * toSun[1], pole[2] - d * toSun[2]]);
  const beta = unit(cross(toSun, north));
  return [...north, ...beta, ...toSun];
}

/** The transpose of a column-by-column 3x3 matrix: its inverse, for a rotation. */
const transpose = (m: number[]) => [0, 1, 2].flatMap((c) => [m[c]!, m[c + 3]!, m[c + 6]!]);

/** OpenSpace's KeplerTranslation for an orbit. */
export function kepler(orbit: Orbit): object {
  return {
    Type: 'KeplerTranslation',
    Eccentricity: orbit.eccentricity,
    SemiMajorAxis: (orbit.semiMajorAxis * Au) / 1000, // km
    Inclination: orbit.inclination,
    AscendingNode: orbit.ascendingNode,
    ArgumentOfPeriapsis: orbit.argumentOfPeriapsis,
    MeanAnomaly: orbit.meanAnomaly,
    Epoch: orbit.epoch,
    Period: orbit.period * 86400,
  };
}

const Gui = { Path: '/Free Star Trader/Star system' };

/**
 * The star of `system` (node `star`, at the origin of `parent`, whose axes are the
 * ecliptic's), its glare, and `orbits`, a node in the frame its planets' orbits are given
 * in. In the order to add them.
 */
export function starNodes(
  system: StarSystem, parent: string, star: string, orbits: string,
  look: { glareTexture: string; colour: Vec3 },
): object[] {
  const radius = (system.radius ?? 0.1) * SolarRadius;
  // The module's sizing: a glare that grows with the star's size and temperature.
  const teff = system.temperature === null ? 1 : (system.temperature / SunTeff) ** 2;
  return [
    {
      Identifier: star,
      Parent: parent,
      Renderable: {
        Type: 'RenderableGlobe',
        Radii: radius,
        PerformShading: false,
        Layers: {
          ColorLayers: [{ Identifier: 'StarColor', Type: 'SolidColor', Color: look.colour, Enabled: true }],
        },
      },
      GUI: { Name: system.name, ...Gui },
    },
    ...(look.glareTexture ? [{
      Identifier: `${star}_Glare`,
      Parent: star,
      Renderable: {
        Type: 'RenderablePlaneImageLocal',
        Size: 59 * radius * teff,
        Origin: 'Center',
        Billboard: true,
        Texture: look.glareTexture,
        BlendMode: 'Additive',
        Opacity: 0.65,
        MultiplyColor: look.colour,
      },
      GUI: { Name: `${system.name} glare`, ...Gui, Hidden: true },
    }] : []),
    {
      Identifier: orbits,
      Parent: parent,
      Transform: { Rotation: { Type: 'StaticRotation', Rotation: orbitFrame(system) } },
      GUI: { Name: `${system.name} orbits`, ...Gui, Hidden: true },
    },
  ];
}

/**
 * A planet on its orbit round `star`, as a child of `orbits` (see starNodes), and its
 * zone's anchor, which keeps the ecliptic axes. Empty without a known orbit.
 */
export function planetNodes(
  system: StarSystem, letter: string, orbits: string, star: string,
): object[] {
  const planet = system.planets.find((p) => p.letter === letter);
  const orbit = planet && planetOrbit(planet);
  if (!planet || !orbit) return [];
  const id = planetNode(letter);
  return [
    {
      Identifier: id,
      Parent: orbits,
      Transform: { Translation: kepler(orbit) },
      Renderable: {
        Type: 'RenderableGlobe',
        // Unknown sizes are drawn as Earth's, as zoneById has them.
        Radii: (planet.radius ?? 1) * EarthRadius,
        PerformShading: true,
        Layers: {
          ColorLayers: [{
            Identifier: 'ColorFromSize', Type: 'SolidColor', Color: planetColour(planet.radius), Enabled: true,
          }],
        },
        LightSourceNode: star,
        AmbientIntensity: 0.5,
      },
      GUI: { Name: planet.name, ...Gui },
    },
    {
      Identifier: planetZoneNode(letter),
      Parent: id,
      // Undoes the orbits' frame: zones keep the ecliptic axes.
      Transform: { Rotation: { Type: 'StaticRotation', Rotation: transpose(orbitFrame(system)) } },
      GUI: { Name: `${planet.name} zone`, ...Gui, Hidden: true },
    },
  ];
}
