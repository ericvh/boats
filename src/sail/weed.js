// Seaweed on what she has under the water: keel or daggerboards, rudders and propellers. It drags, it spoils the bite of a
// rudder, and it stays until it is cleared. Part of the physics: no graphics. The rafts it comes from are one of the hazards (mild.js).
//
// How it comes off, as on a real boat: going astern washes it off keel and rudders, and a propeller turned astern throws its
// own off; a daggerboard comes clean when it is pulled up; and the crew can push it off, the rudder's with a stick over the
// stern while she sails, the rest only once she has all but stopped. How much it drags and how long it takes are estimates.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), least = 0.02;
/** drag: area of it, m2, for each metre of a blade's depth; bite: share of a rudder's or keel's lift it takes; thrust: of a propeller's. */
export const WEED = { drag: 0.045, bite: 0.3, thrust: 0.75 };
const STICK = 6, STOPPED = 1.5;            // knots: the most at which the crew can reach the rudder, and the keel and propeller
const SECS = { rudder: 9, keel: 16, prop: 14 };

export class Weed {
  constructor(boat) { this.b = boat; this.reset(); }
  /** Each 0 (clean) to 1 (all it will hold): port and starboard, a lone one first, as Boat has its rudders and boards. */
  reset() { this.keel = [0, 0]; this.rudder = [0, 0]; this.prop = [0, 0]; this.clearing = false; this.slow = false; }
  get any() { return this.keel.some((x) => x > 0) || this.rudder.some((x) => x > 0) || this.prop.some((x) => x > 0); }

  /** What has weed on it, in words: ["keel", "port rudder"]. */
  get where() {
    const b = this.b, S = b.spec, board = S.keel.kind === 'board' ? 'daggerboard' : 'keel', of = (list, name, two) => { const on = list.map((x) => x > 0); return !on.some(Boolean) ? [] : !two ? [name] : on[0] && on[1] ? [`both ${name}s`] : [`${on[1] ? 'starboard' : 'port'} ${name}`]; };
    return [...of(this.keel, board, !S.mono), ...of(this.rudder, 'rudder', b.rudderSides.length > 1), ...of(this.prop, 'propeller', S.engine.n > 1)];
  }
  /** "the keel, the rudder and the propeller" */
  get list() { const w = this.where.map((x) => (/^both/.test(x) ? x : `the ${x}`)); return w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0] || ''; }

  /** Some more of it on a part ('keel', 'rudder' or 'prop'), side i. True if that part was clean until now. */
  take(part, i, much) { const q = this[part], was = q[i]; q[i] = Math.min(1, was + much); return !was && q[i] > 0; }
  /** The crew set about it, or leave off. */
  clear() { this.clearing = !this.clearing && this.any; this.slow = false; }
  /** What they are at now: [part, side], or null when she is going too fast for any of it. */
  get job() { const kn = Math.abs(this.b.out.bsp || 0), at = (part) => { const i = this[part].findIndex((x) => x > 0); return i < 0 ? null : [part, i]; }; return (kn < STICK && at('rudder')) || (kn < STOPPED && (at('keel') || (this.b.c.throttle.every((t) => Math.abs(t) < 0.05) && at('prop')))) || null; }

  step(dt) {
    if (!this.any) { this.clearing = false; return; } const b = this.b, S = b.spec, astern = b.v[2], off = (part, i, x) => { const q = this[part]; if (q[i] > 0 && (q[i] -= x) < least) q[i] = 0; };
    if (astern > 0.3) for (const i of [0, 1]) { off('keel', i, dt * astern / 5); off('rudder', i, dt * astern / 5); }
    for (const i of [0, 1]) { if (b.c.throttle[S.engine.n > 1 ? i : 0] < -0.2) off('prop', i, dt / 5); if (S.keel.draftUp && b.boards[i] < 0.15) off('keel', i, dt / 3); }
    if (this.clearing) { const J = this.job; if (J) { off(J[0], J[1], dt / SECS[J[0]]); this.slow = false; } else if (!this.slow) { this.slow = true; b.damage.say(this.rudder.some((x) => x > 0) ? `Slow down below ${STICK} knots so they can reach the rudder.` : 'Stop her, or go astern: they cannot reach the rest while she is moving.', 1); } }
    if (!this.any) { this.clearing = false; b.damage.say('That is the last of the weed off her.', 0); }
  }

  /** What it does to a keel's or rudder's lift and drag: k as foil() gives it, for a blade `deep` metres in the water of area A. */
  spoil(k, x, deep, A) { k.cl *= 1 - WEED.bite * x; k.cd += (WEED.drag * x * deep) / Math.max(0.01, A); }
  /** Share of its thrust propeller i still gives. */
  thrust(i) { return 1 - WEED.thrust * this.prop[i]; }
  /** Enough of it to be worth the crew's mention. */
  get heavy() { return clamp(Math.max(...this.keel) + 0.6 * Math.max(...this.rudder), 0, 2) > 0.5; }
}
