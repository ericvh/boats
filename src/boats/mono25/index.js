// Monohull 25 (standard rig, pop-top, two-settee interior) - assembles the model.
// Add &layout=dinette to the address for the port dinette that some boats have instead.
// Her keel is an option (src/options.js): the swing keel most were built with, the fixed fin, or the later wing keel.

import { Kit } from '../../kit.js';
import { SPEC, KEELS, hb } from './lines.js';
import { makeMats } from './mats.js';
import { buildHull, buildKeels } from './hull.js';
import { buildTrunk } from './trunk.js';
import { buildDeck } from './deck.js';
import { buildRig } from './rig.js';
import { buildInterior } from './interior.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0, s: 1.38, y: 0.47, heading: 0 },
  { id: 'helm', label: 'Cockpit, facing aft', t: 0, s: 1.7, y: 0.47, heading: 180 },
  { id: 'companionway', label: 'Companionway step', t: 0.02, s: 2.2, y: 0.66, heading: 0 },
  { id: 'cabin', label: 'Cabin, looking forward', t: 0.28, s: 2.85, y: -0.22, heading: 0 },
  { id: 'galley', label: 'Galley', t: 0.05, s: 2.82, y: -0.22, heading: -125 },
  { id: 'settee', label: 'Port settee and table', t: 0.3, s: 3.35, y: -0.22, heading: -48 },
  { id: 'aft', label: 'Cabin, looking aft', t: 0.28, s: 3.95, y: -0.22, heading: 180 },
  { id: 'head', label: 'Head', t: 0.26, s: 4.64, y: -0.21, heading: -38 },
  { id: 'vberth', label: 'V-berth', t: 0.1, s: 5.25, y: -0.16, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: 1.03, s: 2.9, y: 1.0, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 0.24, s: 6.2, y: 1.17, heading: 0 },
  { id: 'cabintop', label: 'Cabin top, looking aft', t: 0.3, s: 5.1, y: 1.4, heading: 180 },
];

const DINETTE = new URLSearchParams(globalThis.location?.search || '').get('layout') === 'dinette';
if (DINETTE) Object.assign(PLACES.find((p) => p.id === 'settee'), { id: 'dinette', label: 'Dinette', t: 0.36, s: 3.3, heading: -62 });

/** Waterplane just inside the hull: the cabin sole lies below the waterline. */
function dryOutline() {
  const ss = [0.3, 0.6, 1, 1.5, 2, 2.6, 3.2, 3.8, 4.4, 5, 5.5, 6, 6.4, 6.7];
  const half = ss.map((s) => [Math.max(0.01, hb(s, 0) - 0.02), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}

export function build(M) {
  const K = new Kit(), C = makeMats();
  buildHull(K, M, C);
  buildTrunk(K, M, C);
  buildDeck(K, M, C);
  buildRig(K, M, C);
  K.below(() => buildInterior(K, M, C, DINETTE ? 'dinette' : 'settees'));
  const out = K.build();
  out.group.name = 'mono25';
  // her keels: built apart, one shown (src/options.js). Under sail they are parts too, so that the simulator leaves them out of
  // its plan of the hull, and swings the swing keel's blade (parts.keel).
  const keels = buildKeels(M);
  for (const [id, k] of Object.entries(keels)) { out.group.add(k.group); out.tris += k.tris; if (Kit.split) Object.assign(out.parts, k.parts, { [`keel_${id}`]: { group: k.group } }); }
  const keel = { id: 'keel', label: 'Keel', on: 'swing', choices: Object.entries(KEELS).map(([id, k]) => ({ id, label: k.label, note: k.note, group: keels[id].group })) };
  return { ...out, places: PLACES, spec: { ...SPEC, layout: `standard rig, pop-top, ${DINETTE ? 'dinette' : 'two-settee'} interior`, short: 'Monohull 25', stoop: true }, dry: [dryOutline()], options: [keel] };
}
