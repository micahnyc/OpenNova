// Computes Kepler elements for the planets at a chosen epoch from JPL's "Approximate
// Positions of the Planets" (https://ssd.jpl.nasa.gov/planets/approx_pos.html) and
// writes them into common/assets/solarsystem/orbits.asset.
//
// Usage: node common/scripts/orbital-elements.mjs [--epoch 2026-01-01] [--write]
//
// Table 1 is used for epochs in 1800-2050 AD, Table 2a/2b (with the extra mean anomaly
// terms for Jupiter-Neptune) otherwise. Choose an epoch near when the game is set:
// fixed Kepler elements drift away from the epoch.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

// [a (au), e, I (deg), L (deg), long. perihelion (deg), long. asc. node (deg)]
// Each planet: [elements at J2000, rates per Julian century].
const Table1 = {
  Mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
            [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
          [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  Earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0],
          [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  Mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
         [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  Jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
            [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  Saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
           [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  Uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503],
           [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  Neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
            [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};

const Table2a = {
  Mercury: [[0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819],
            [0.00000000, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182]],
  Venus: [[0.72332102, 0.00676399, 3.39777545, 181.97970850, 131.76755713, 76.67261496],
          [-0.00000026, -0.00005107, 0.00043494, 58517.81560260, 0.05679648, -0.27274174]],
  Earth: [[1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389],
          [-0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.31795260, -0.24123856]],
  Mars: [[1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984],
         [0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431]],
  Jupiter: [[5.20248019, 0.04853590, 1.29861416, 34.33479152, 14.27495244, 100.29282654],
            [-0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619]],
  Saturn: [[9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702],
           [-0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002]],
  Uranus: [[19.18797948, 0.04685740, 0.77298127, 314.20276625, 172.43404441, 73.96250215],
           [-0.00020455, -0.00001550, -0.00180155, 428.49512595, 0.09266985, 0.05739699]],
  Neptune: [[30.06952752, 0.00895439, 1.77005520, 304.22289287, 46.68158724, 131.78635853],
            [0.00006447, 0.00000818, 0.00022400, 218.46515314, 0.01009938, -0.00606302]],
};

// Table 2b: extra mean anomaly terms b*T^2 + c*cos(f*T) + s*sin(f*T), in degrees.
const Table2b = {
  Jupiter: [-0.00012452, 0.06064060, -0.35635438, 38.35125000],
  Saturn: [0.00025899, -0.13434469, 0.87320147, 38.35125000],
  Uranus: [0.00058331, -0.97731848, 0.17689245, 7.67025000],
  Neptune: [-0.00041348, 0.68346318, -0.10162547, 7.67025000],
};

const Order = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const J2000 = Date.UTC(2000, 0, 1, 12);
const Months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const norm = (deg) => ((deg % 360) + 360) % 360;
const rad = (deg) => (deg * Math.PI) / 180;
const fixed = (x, digits) => Number(x.toFixed(digits));

export function elementsAt(date) {
  const T = (date.getTime() - J2000) / (36525 * 86400000);
  const year = date.getUTCFullYear();
  const useTable1 = year >= 1800 && year <= 2050;
  const table = useTable1 ? Table1 : Table2a;

  const planets = {};
  for (const name of Order) {
    const [base, rate] = table[name];
    let [a, e, I, L, peri, node] = base.map((v, i) => v + rate[i] * T);
    let M = L - peri;
    if (!useTable1 && Table2b[name]) {
      const [b, c, s, f] = Table2b[name];
      M += b * T * T + c * Math.cos(rad(f * T)) + s * Math.sin(rad(f * T));
    }
    // A negative inclination is the same orbit with the node on the other side.
    if (I < 0) {
      I = -I;
      node += 180;
    }
    planets[name] = {
      SemiMajorAxisAU: fixed(a, 8),
      Eccentricity: fixed(e, 8),
      Inclination: fixed(I, 8),
      AscendingNode: fixed(norm(node), 8),
      ArgumentOfPeriapsis: fixed(norm(peri - node), 8),
      MeanAnomaly: fixed(norm(M), 8),
      // From the mean longitude rate, so the planet keeps the right longitude over time.
      PeriodDays: fixed((360 * 36525) / rate[3], 4),
    };
  }

  const epoch = `${year} ${Months[date.getUTCMonth()]} ${String(date.getUTCDate()).padStart(2, '0')} 12:00:00`;
  return { epoch, table: useTable1 ? 'Table 1 (1800-2050)' : 'Tables 2a and 2b (3000 BC-3000 AD)', planets };
}

function toLua({ epoch, table, planets }) {
  const lines = Order.map((name) => {
    const fields = Object.entries(planets[name]).map(([k, v]) => `${k} = ${v}`).join(', ');
    return `  ${name} = { ${fields} }`;
  });
  return [
    `-- Generated by common/scripts/orbital-elements.mjs from JPL ${table}.`,
    `local Epoch = "${epoch}"`,
    '',
    'local Planets = {',
    lines.join(',\n'),
    '}',
  ].join('\n');
}

function main() {
  const { values } = parseArgs({
    options: {
      epoch: { type: 'string', default: '2026-01-01' },
      write: { type: 'boolean', default: false },
    },
  });

  const date = new Date(`${values.epoch}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`Bad --epoch "${values.epoch}"`);
  const lua = toLua(elementsAt(date));

  if (!values.write) {
    console.log(lua);
  }
  else {
    const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'solarsystem', 'orbits.asset');
    const text = readFileSync(file, 'utf8');
    const begin = '-- BEGIN GENERATED PLANETS';
    const end = '-- END GENERATED PLANETS';
    const start = text.indexOf(begin);
    const stop = text.indexOf(end);
    if (start < 0 || stop < start) throw new Error(`Markers not found in ${file}`);
    writeFileSync(file, `${text.slice(0, start + begin.length)}\n${lua}\n${text.slice(stop)}`);
    console.log(`Updated ${file} for epoch ${values.epoch}`);
  }
}

// Run only from the command line, not when imported.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
