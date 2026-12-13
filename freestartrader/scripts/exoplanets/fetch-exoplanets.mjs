// Downloads the known exoplanets within a set distance of the Sun from the NASA
// Exoplanet Archive and writes them to freestartrader/data/exoplanets.csv, the
// source of the galaxy map's star systems.
//
// Usage: node freestartrader/scripts/exoplanets/fetch-exoplanets.mjs [--max-ly 500]
//
// Uses the Planetary Systems Composite Parameters table (pscomppars): one row per
// confirmed planet, with the archive's best value for each column. Rows are sorted by
// distance, then host and planet name, so a rerun only changes lines whose data changed.
//
// This research has made use of the NASA Exoplanet Archive, which is operated by the
// California Institute of Technology, under contract with the National Aeronautics and
// Space Administration under the Exoplanet Exploration Program.

import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const LY_PER_PARSEC = 3.261563777;

// Columns kept, in order. See
// https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html
const COLUMNS = [
  // System and host star
  'hostname', // star name used by the archive
  'hd_name', 'hip_name', 'tic_id', // other catalogue names
  'sy_snum', 'sy_pnum', // stars and planets in the system
  'ra', 'dec', 'sy_dist', // position: degrees (J2000), distance in parsecs
  'st_spectype', 'st_teff', 'st_rad', 'st_mass', 'st_lum', 'st_age',
  'sy_vmag',
  // Planet
  'pl_name', 'pl_letter',
  'pl_orbper', 'pl_orbsmax', 'pl_orbeccen', 'pl_orbincl', // days, au, -, degrees
  'pl_rade', 'pl_bmasse', 'pl_eqt', 'pl_insol', // Earth radii, Earth masses, K, Earth flux
  'discoverymethod', 'disc_year',
];

const { values } = parseArgs({
  options: { 'max-ly': { type: 'string', default: '500' } },
});
const maxLy = Number(values['max-ly']);
if (!(maxLy > 0)) throw new Error(`--max-ly must be a positive number, got ${values['max-ly']}`);
const maxPc = maxLy / LY_PER_PARSEC;

const query =
  `select ${COLUMNS.join(',')} from pscomppars ` +
  `where sy_dist <= ${maxPc.toFixed(4)} ` +
  `order by sy_dist, hostname, pl_name`;
const url =
  'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=csv&query=' +
  encodeURIComponent(query);

const response = await fetch(url);
if (!response.ok) {
  throw new Error(`Exoplanet Archive returned ${response.status}: ${await response.text()}`);
}
const csv = (await response.text()).replace(/\r\n/g, '\n').trimEnd() + '\n';

const header = csv.slice(0, csv.indexOf('\n')).split(',');
if (header.join(',') !== COLUMNS.join(',')) {
  throw new Error(`Unexpected columns from the archive: ${header.join(',')}`);
}
const rows = csv.split('\n').length - 2;
if (rows < 100) throw new Error(`Only ${rows} planets came back; refusing to overwrite.`);

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../../data/exoplanets.csv');
writeFileSync(out, csv);
const hosts = new Set(csv.split('\n').slice(1, -1).map((line) => line.split(',')[0]));
console.log(`Wrote ${rows} planets in ${hosts.size} systems within ${maxLy} ly to ${out}`);
