// The status page (docs/index.html) says when it was last updated. Whoever changes it
// sets that time too (see CLAUDE.md). This catches a change that didn't: the "updated"
// time must be no earlier than the commit before the change, to the minute.
//
// - With the page changed but not committed: compared with the last commit.
// - Otherwise: the last commit that changed the page is compared with its parent.
//
// Skipped where git or the history it needs isn't there, as in a shallow clone.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const Page = 'docs/index.html';
const Months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function git(...args: string[]): string | null {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .trim();
  }
  catch {
    return null;
  }
}

/** "updated 12 Dec 2026, 9:49 pm ET" as a comparable YYYYMMDDhhmm number, Eastern time. */
export function pageTime(html: string): number {
  const m = /updated (\d{1,2}) ([A-Z][a-z]{2}) (\d{4}), (\d{1,2}):(\d{2}) ([ap]m) ET/.exec(html);
  assert.ok(m, `${Page} has no "updated 12 Dec 2026, 9:49 pm ET" line`);
  const [, day, month, year, hour, minute, half] = m;
  const monthIndex = Months.indexOf(month!);
  assert.ok(monthIndex >= 0, `Unknown month "${month}" in ${Page}`);
  const h = (Number(hour) % 12) + (half === 'pm' ? 12 : 0);
  return stamp(Number(year), monthIndex + 1, Number(day), h, Number(minute));
}

/** A commit time (seconds since the epoch) the same way, in Eastern time. */
export function easternTime(epochSeconds: number): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    }).formatToParts(new Date(epochSeconds * 1000)).map((p) => [p.type, p.value]),
  );
  return stamp(+parts['year']!, +parts['month']!, +parts['day']!, +parts['hour']!, +parts['minute']!);
}

function stamp(year: number, month: number, day: number, hour: number, minute: number): number {
  return (((year * 100 + month) * 100 + day) * 100 + hour) * 100 + minute;
}

/** A stamp as "2026-12-12 21:49 ET", for messages. */
function show(t: number): string {
  const d = String(t);
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)} ${d.slice(8, 10)}:${d.slice(10, 12)} ET`;
}

test('the Eastern time conversions agree', () => {
  assert.equal(pageTime('updated 12 Dec 2026, 9:49 pm ET'), 202612122149);
  assert.equal(pageTime('updated 1 Jul 2026, 12:05 am ET'), 202607010005);
  assert.equal(pageTime('updated 1 Jul 2026, 12:05 pm ET'), 202607011205);
  // 13 Dec 2026, 02:49 UTC is 9:49 pm the day before in New York (EST).
  assert.equal(easternTime(Date.UTC(2026, 11, 13, 2, 49) / 1000), 202612122149);
  // In summer New York is 4 hours behind UTC (EDT).
  assert.equal(easternTime(Date.UTC(2026, 6, 1, 16, 5) / 1000), 202607011205);
});

test(`${Page}'s "updated" time was set when it last changed`, (t) => {
  const changed = git('status', '--porcelain', '--', Page);
  if (changed === null) return t.skip('no git');
  let html: string;
  let before: string | null;
  let what: string;
  if (changed !== '') {
    html = readFileSync(`${root}/${Page}`, 'utf8');
    before = git('log', '-1', '--format=%ct', 'HEAD');
    what = 'The uncommitted change to it';
  }
  else {
    const last = git('log', '-1', '--format=%H', '--', Page);
    if (!last) return t.skip(`no history for ${Page}`);
    html = git('show', `${last}:${Page}`) ?? '';
    before = git('log', '-1', '--format=%ct', `${last}^`);
    what = `Commit ${last.slice(0, 7)}, which changed it,`;
  }
  if (!before) return t.skip('no earlier commit to compare with');
  const updated = pageTime(html);
  const earliest = easternTime(Number(before));
  assert.ok(
    updated >= earliest,
    `${what} left its "updated" time at ${show(updated)}, before the previous commit ` +
    `(${show(earliest)}). ` +
    'Set it to now, in Eastern time.',
  );
});
