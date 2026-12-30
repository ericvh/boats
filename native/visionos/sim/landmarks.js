// Landmarks in the app: the buildings, bridges and lighthouses of a real place, as the web page has them. What stands where, its
// shape, what a mast can strike and the room under a bridge are the web page's own (src/sail/landmarks.js, structures.js and
// landmarks/sets.js); the web page draws them with three.js (landmarks-view.js), and here they are handed to Swift (Places.swift)
// as one mesh. The tall buildings of each place come from the files beside sets.js, which tools/bundle.py puts in blocks.js.

import { layOut, setsNear, airDraft, Ground } from '../../../src/sail/landmarks.js';
import { settings } from '../../../src/settings.js';
import { BLOCKS } from './blocks.js';
import { pictured } from './around.js';

let laid = null, n = 0, count = 0, overT = 0, overWas = '';
const nothing = new Ground(), m = (x) => `${x.toFixed(x < 20 ? 1 : 0)} m`;

export const marks = {
  /** What has a name: [{ text, x, z, kind, clear }], for the Place page. */
  get names() { return laid ? laid.names : []; },
  get ground() { return laid ? laid.ground : nothing; },
  air: (spec) => airDraft(spec),
  /** Which laying-out this is, for Swift to know when to draw again; 0 with nothing standing. */
  get n() { return laid ? n : 0; },
  /** Whether the settings had them shown when they were last laid. */
  shown: true,

  /** Put up what stands at a place (terrain.js Ground), if the settings want it; none: take it away. */
  lay(place) {
    laid = null; overWas = ''; this.shown = !!settings.landmarks; if (!place || !this.shown) return;
    const sets = setsNear(place.lat, place.lon).map((s) => ({ ...s, blocks: s.blocks ? BLOCKS[s.id] || null : null })); if (!sets.length) return;
    const L = layOut(place, sets); if (!L.build.pos.length) return; laid = L; n = ++count;
  },

  /** Under a bridge a mast higher than the room there is does not pass (app.js overhead): it comes down, if things can break; if not, she is told. level: how high the tide stands. */
  overhead(menu, dt, level) {
    if ((overT += dt) < 0.2) return; overT = 0; const b = menu.boat, o = !laid || pictured() ? null : laid.ground.over(b.p[0], b.p[2]); if (!o) { overWas = ''; return; } if (o.name === overWas || b.damage.mast) return; overWas = o.name;
    const room = o.clear - level, need = airDraft(b.spec) * Math.max(0, b.R[4]);
    if (need < room) return menu.say(`Under the ${o.name}: ${m(room)} of room, and her mast stands ${m(need)}.`, 6);
    if (!b.damage.on) return menu.say(`The ${o.name} has ${m(room)} under it, and her mast stands ${m(need)}. It would have come down, if things could break.`, 10, 1);
    b.damage.rig = 1; b.damage.dismast(); b.damage.events = b.damage.events.filter((e) => e.is !== 'say'); menu.say(`Her mast, ${m(need)} high, has struck the ${o.name}: there are only ${m(room)} under it.`, 12, 2);
  },

  /**
   * All that stands, to draw: { pos, nor: three numbers a corner, three corners a triangle; uv: where each corner's colour is in
   * `palette` (red, green and blue bytes, side by side); lamps: eight numbers each, x, y, z, red, green, blue, and for one that
   * flashes how many seconds from one group of flashes to the next and how many flashes in it (0, 0: steady) }. Null with nothing.
   */
  mesh() {
    if (!laid) return null; const B = laid.build, nv = B.pos.length / 3, at = new Uint16Array(nv), seen = new Map(), palette = [], to8 = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
    for (let i = 0; i < nv; i++) { const r = to8(B.col[i * 3]), g = to8(B.col[i * 3 + 1]), b = to8(B.col[i * 3 + 2]), k = (r << 16) | (g << 8) | b; let j = seen.get(k); if (j === undefined) { j = palette.length / 3; seen.set(k, j); palette.push(r, g, b); } at[i] = j; }
    const uv = new Float32Array(nv * 2), all = palette.length / 3; for (let i = 0; i < nv; i++) { uv[i * 2] = (at[i] + 0.5) / all; uv[i * 2 + 1] = 0.5; }
    return { pos: new Float32Array(B.pos), nor: new Float32Array(B.nor), uv, palette: new Uint8Array(palette), lamps: B.lamps.flatMap((l) => [...l.at, ...l.col, l.flash ? l.flash[0] : 0, l.flash ? l.flash[1] : 0]) };
  },
};
