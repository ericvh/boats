// What the polar tools share: the winds and angles, the choice of headsail, and finding a boat by name or folder.
// polars.js is only loaded when a boat is looked up: make-polars.js runs while that file is being written over.
import { SAILING, versions } from '../src/sail/specs.js';
import { settle } from '../src/sail/polar.js';
import { KINDS } from '../src/sail/aero.js';

export const TWS = [6, 8, 10, 12, 16, 20, 25], TWA = [40, 45, 52, 60, 75, 90, 105, 120, 135, 150, 165];

/** Every boat of this site and each version with polars of its own, by the name of those polars: [the boat, as she is fitted]. */
export const ALL = { ...Object.fromEntries(Object.entries(SAILING).map(([id, S]) => [id, [id, S]])), ...versions() };

/** A boat by that name, or in a folder (relative to this repository): { name, id, spec, polar: her stored polar or null }. */
export async function find(which) {
  if (ALL[which]) return { name: which, id: ALL[which][0], spec: ALL[which][1], polar: (await import('../src/sail/polars.js')).POLARS[which] || null };
  const dir = which.replace(/\/+$/, ''), spec = (await import(`../${dir}/sailing.js`)).SAILING;
  let polar = null; try { polar = (await import(`../${dir}/polars.js`)).POLARS; } catch { /* she has none yet */ }
  return { name: dir.split('/').pop(), id: 'boat', spec, polar };
}

/** The fastest she settles to there, over the headsails she would set: { r: that run, or null if she cannot sail there; which: the headsail's index }.
 *  kite: try the symmetric spinnaker too, as a racing crew would. */
export function best(id, spec, tws, angle, { model, kite = false } = {}) {
  let top = null, which = 0;
  const trial = (reefed) => (spec.headsails.length ? spec.headsails : [{ id: 'main', kind: 'jib' }]).forEach((h, i) => {      // a boat with a mainsail alone is tried with that
    if (h.kind === 'storm') return;                            // the crew sets that by the wind alone
    if (h.kind === 'symmetric' && (!kite || angle < 75)) return;      // set only when asked for
    if (angle < 52 && !['jib', 'genoa'].includes(h.kind)) return;
    const r = settle(id, spec, { tws, angle, set: h.id, seconds: 70, reefed }, model);
    if (i && r.aws > KINDS[h.kind].strong) return;
    if (Math.abs(Math.abs(r.twa) - angle) < 6 && r.bsp > (top?.bsp ?? 0) + 0.03) { top = r; which = i; }
  });
  trial(false); if (!top) trial(true);                         // she set out with everything up and never got going at that angle: she would, with the reefs in
  return { r: top, which };
}

/** The text of a file, in Node or the JavaScriptCore shell. */
export const text = async (path) => (globalThis.readFile ? globalThis.readFile(path) : (await import('node:fs')).readFileSync(path, 'utf8'));
