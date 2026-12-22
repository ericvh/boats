// Sail aerodynamics.
//
// Best-trim lift and drag against apparent wind angle are the published tables of the Offshore Racing
// Congress velocity prediction program (ORC VPP Documentation 2023, tables 5.1, 5.4, 5.6, 5.7 and 5.9), the
// induced drag follows its effective-height method (5.4.3). Those tables assume perfect trim, so a
// trim response is laid over them: ease too far and the sail luffs, sheet too hard and it stalls
// towards flat-plate behaviour. That response curve is this project's own, not ORC's.

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const step = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

/** Straight-line table lookup. */
export function table(xs, ys) {
  return (x) => {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
    return ys[ys.length - 1];
  };
}

const MB = [0, 7, 9, 12, 28, 60, 90, 120, 150, 180];
const JB = [7, 15, 20, 27, 50, 60, 100, 150, 180];
const FB = [7, 15, 20, 27, 35, 41, 45, 50, 53, 60, 67, 70, 75, 80, 90, 100, 115, 120, 130, 150, 170, 180];
const SB = [28, 41, 50, 60, 67, 75, 100, 115, 130, 150, 170, 180];

/** cl, cd: ORC best-trim coefficients. trim: sheet angle off the centreline that gives them. min: closest the sheet can bring the sail.
 * strong: apparent wind in knots above which a prudent crew takes the sail down. */
export const KINDS = {
  main: { strong: 99, kp: 0.01379, min: 0,
    cl: table(MB, [0, 0.86207, 1.05172, 1.16379, 1.34698, 1.35345, 1.26724, 0.93103, 0.38793, -0.11207]),
    cd: table(MB, [0.0431, 0.02586, 0.02328, 0.02328, 0.03259, 0.11302, 0.3825, 0.96888, 1.31578, 1.34483]),
    trim: table([0, 20, 28, 40, 60, 80, 100, 120, 180], [0, 1, 6, 17, 35, 53, 69, 80, 88]) },
  jib: { strong: 45, kp: 0.016, min: 8,
    cl: table(JB, [0, 1, 1.375, 1.45, 1.45, 1.25, 0.4, 0, -0.1]),
    cd: table(JB, [0.05, 0.032, 0.031, 0.037, 0.25, 0.35, 0.73, 0.95, 0.9]),
    trim: table([0, 15, 20, 27, 35, 50, 60, 100, 180], [8, 8, 9, 11, 18, 31, 39, 66, 85]) },
  genoa: { strong: 32, kp: 0.016, min: 10,
    cl: table(JB, [0, 0.9, 1.275, 1.4, 1.45, 1.25, 0.4, 0, -0.1]),            // roller-furling genoa allowance, 5.2.2
    cd: table(JB, [0.05, 0.032, 0.031, 0.037, 0.25, 0.35, 0.73, 0.95, 0.9]),
    trim: table([0, 15, 20, 27, 35, 50, 60, 100, 180], [10, 10, 10, 12, 18, 31, 39, 66, 85]) },
  storm: { strong: 99, kp: 0.016, min: 12,                                               // a storm jib: cut flat and small, of heavy cloth (a jib's figures, less a little; est)
    cl: table(JB, [0, 0.85, 1.15, 1.3, 1.35, 1.2, 0.4, 0, -0.1]),
    cd: table(JB, [0.06, 0.042, 0.041, 0.047, 0.25, 0.35, 0.73, 0.95, 0.9]),
    trim: table([0, 15, 20, 27, 35, 50, 60, 100, 180], [12, 12, 12, 13, 18, 31, 39, 66, 85]) },
  trysail: { strong: 99, kp: 0.016, min: 18,                                             // loose-footed, no battens, sheeted to the quarters (est, the same way)
    cl: table(JB, [0, 0.85, 1.15, 1.3, 1.35, 1.2, 0.5, 0.1, -0.1]),
    cd: table(JB, [0.06, 0.042, 0.041, 0.047, 0.25, 0.35, 0.8, 1.05, 1.1]),
    trim: table([0, 20, 27, 35, 50, 60, 100, 180], [18, 18, 18, 20, 31, 39, 68, 85]) },
  code0: { strong: 22, kp: 0.02, min: 12,                                                // headsail set flying, half width 62.5%
    cl: table(FB, [0, 0.63, 0.96, 1.315, 1.44, 1.475, 1.48, 1.46, 1.45, 1.4, 1.265, 1.2, 1.09, 0.995, 0.8, 0.608, 0.357, 0.291, 0.176, 0.024, -0.012, -0.022]),
    cd: table(FB, [0.05, 0.044, 0.045, 0.06, 0.095, 0.135, 0.165, 0.205, 0.235, 0.295, 0.355, 0.38, 0.415, 0.455, 0.5, 0.522, 0.51, 0.504, 0.486, 0.451, 0.392, 0.37]),
    trim: table([0, 25, 35, 50, 70, 100, 180], [12, 12, 18, 30, 46, 68, 88]) },
  gennaker: { strong: 20, kp: 0.026, min: 18,                                            // half width 80.7%
    cl: table(FB, [-0.194, -0.078, 0.165, 0.601, 0.902, 1.028, 1.082, 1.14, 1.16, 1.185, 1.18, 1.17, 1.15, 1.125, 1.065, 0.92, 0.585, 0.45, 0.244, 0.035, 0, 0]),
    cd: table(FB, [0.049, 0.068, 0.087, 0.126, 0.184, 0.223, 0.252, 0.291, 0.315, 0.369, 0.422, 0.441, 0.466, 0.483, 0.512, 0.53, 0.54, 0.527, 0.473, 0.39, 0.318, 0.29]),
    trim: table([0, 35, 50, 70, 100, 130, 180], [18, 18, 28, 43, 65, 82, 92]) },
  spinnaker: { strong: 18, kp: 0.02648, min: 25,                                         // asymmetric tacked on the centreline: table 5.7
    cl: table(SB, [0.01738, 0.69825, 0.89933, 1.04, 1.072, 1.075, 0.985, 0.805, 0.372, 0.1, 0.02, 0]),
    cd: table(SB, [0.15405, 0.23925, 0.30877, 0.38852, 0.43624, 0.47713, 0.5453, 0.56574, 0.475, 0.352, 0.29, 0.262]),
    trim: table([0, 45, 60, 80, 110, 140, 180], [25, 25, 34, 48, 70, 85, 95]) },
  symmetric: { strong: 20, kp: 0.02639, min: 25,                                         // on a pole: ORC table 5.6
    cl: table(SB, [-0.0236, 0.65965, 0.86143, 0.9918, 1.026, 1.026, 0.92, 0.805, 0.635, 0.36, 0.11, 0]),
    cd: table(SB, [0.18194, 0.26744, 0.33721, 0.41724, 0.46512, 0.50616, 0.58824, 0.615, 0.636, 0.65, 0.65, 0.63954]),
    trim: table([0, 45, 60, 80, 110, 140, 180], [25, 25, 34, 48, 70, 85, 95]) },
};
/** Sails of light cloth, set flying. */
export const isLight = (kind) => kind === 'gennaker' || kind === 'spinnaker' || kind === 'symmetric';
/** Best angle of a spinnaker pole, degrees round from dead ahead: square to the apparent wind, as far as the rig lets it go. */
export const bestPole = (awa, max = 75) => Math.min(max, Math.max(5, awa - 90));

/** Headsails a whisker pole can hold out to windward. */
export const canPole = (kind) => kind === 'jib' || kind === 'genoa';
/**
 * What is left of a jib or genoa's pull when it hides behind the main. ORC's own jib table gives it clear air right round to dead
 * downwind; the share lost here is the one between ORC's spinnaker tacked on the centreline and the same sail on a pole
 * (tables 5.7 and 5.8), from the angle at which its jib blanketing (5.6.2) begins. The light sails' tables have it in them already.
 */
export const hidden = table([135, 155, 170, 180], [1, 0.55, 0.44, 0.41]);
/** A headsail poled out to windward, angle degrees off the centreline: the wind meets it leech first and it pulls square to its cloth, as hard as ORC's jib does dead downwind. Too close to the wind it falls in. */
export function poledForce(kind, awa, angle, out) {
  const a = awa + angle - 180, fill = step(14, 42, a), C = KINDS[kind].cd(180) * fill;      // a: the wind against the cloth
  out.cl = C * Math.cos(a * DEG); out.cd = 0.11 * (1 - fill) + C * Math.sin(Math.max(0, a) * DEG); out.luff = 1 - fill; out.stall = 0; out.lift = 1; out.alpha = a; return out;
}

/** Sheet angle (degrees) that trims a sail best at an apparent wind angle. */
export const bestTrim = (kind, awa, max = 90) => Math.min(max, Math.max(KINDS[kind].min, KINDS[kind].trim(awa)));

/**
 * Sail shape from the controls (this project's own estimate, not ORC's). All 0..1 unless said:
 * outhaul, backstay, cunningham: tension; vang: how hard the boom is held down; car: traveller, as the boom angle (degrees)
 * it holds with the sheet hard in; lead: headsail cars, -1 right aft .. +1 right forward; sheet: boom angle wanted (degrees).
 * Returns per sail: depth (1 = full, 0.62 = flattest), twist (degrees beyond the right amount) and entry (how far forward the draft is).
 */
export function shapeOf(c) {
  const A = Math.max(c.mainSheet, c.car), twist = Math.min(25, Math.max(0, A - c.car) * (1 - 0.85 * c.vang) * 1.1);
  return {
    main: { depth: clamp(1 - 0.16 * c.outhaul - 0.18 * c.backstay - 0.04 * c.cunningham, 0.6, 1), twist, entry: c.cunningham, sheet: A },
    jib: { depth: clamp(1 - 0.38 * c.backstay + 0.08 * c.lead, 0.6, 1.06), twist: -8 * c.lead, entry: 0, sheet: c.jibSheet },
  };
}

/**
 * A mainsail's battens (this project's own estimate). B: { n, full } as battensOf in specs.js gives it.
 * battenHold: how well they keep the sail's shape, 0 for none to 1 for all of them right across. Eased past its best angle, a
 * battened sail goes on drawing aft of the bubble at its luff, and flogs less: it loses less lift, makes less drag and wears less.
 * battenAt: how far up the cloth batten i of n is (1 the lowest), as rig.js draws it.
 */
export const battenHold = (B) => (B?.n ? (B.full + 0.4 * (B.n - B.full)) / B.n : 0);
export const battenAt = (i, n) => i / (n + 0.6);
/**
 * Full-length battens curve the way the sail last filled. When the wind comes across, in a tack or a gybe, they have to be pushed
 * through to the new side, and in light air the top ones can stay curved the old way: the sail above them is cambered to windward,
 * and lifts little. This is the share of a main's area above the lowest of the top k of its n battens (k need not be whole).
 */
export function abackShare(n, k) {
  if (!n || k <= 0) return 0;
  const v = clamp(battenAt(n - Math.min(k, n) + 0.5, n), 0, 1), t = 0.15;     // t: the head's width, against the foot's (a square top)
  return ((1 - t) * (1 - v) * (1 - v) / 2 + t * (1 - v)) / ((1 - t) / 2 + t);
}

/**
 * Coefficients of one sail.
 * awa: apparent wind angle 0..180. delta: sail angle off the centreline, positive to leeward, negative if held aback.
  * flat: 1 = full sail, 0.6 = as flat as it goes. twist: degrees more (or, below 0, less) than the right twist. entry: draft forward, 0..1.
 * flow, travel: what the air has settled to and how far it has come this step (flowLag). Without them the air is taken as settled;
 * with them, air that has let go and is not back yet costs lift and adds drag. It never helps.
 * Returns cl, cd (without induced drag), how the sail is drawing, and lift: how high its force acts, against the usual.
 * An open leech loses lift but lowers the force, which helps when overpowered; one too closed stalls at the top.
 * Pulling the draft forward costs a little power but lets the sail fill at a smaller angle of attack.
 * battens (a main's, optional): { hold, aback } as battenHold and abackShare give them. Also returns flog: how hard the cloth shakes,
 * which is the luff less what the battens hold still.
 */
export function sailForce(kind, awa, delta, flat, out, twist = 0, entry = 0, flow = null, travel = 0, battens = null) {
  const K = KINDS[kind], a = awa - delta;                      // angle of attack
  const aBest = Math.max(3, awa - K.trim(awa)) * (1 - 0.22 * entry);
  const CL = K.cl(awa), CD = K.cd(awa), hold = battens?.hold || 0;
  let cl, cd;
  if (a <= aBest) {
    const r = a / aBest, r0 = 0.22 * (1 - 0.45 * hold), fill = r <= r0 ? 0 : Math.sin((Math.PI / 2) * (r - r0) / (1 - r0));
    cl = CL * fill;
    cd = 0.11 * (1 - 0.5 * hold) * (1 - fill) + CD * fill;     // a flogging sail is all drag; battens keep it from flogging so hard
    out.luff = 1 - step(0.2, 0.75, r);
    out.stall = 0;
  } else {
    const s = step(2, 32, a - aBest), sa = Math.sin(a * DEG);
    cl = CL + (Math.max(CL * 0, 1.35 * sa * Math.cos(a * DEG)) - CL) * s;
    cd = CD + (Math.max(CD, 1.3 * sa * sa) - CD) * s;
    out.luff = 0;
    out.stall = s;
  }
  if (flow) {                                                    // air that has let go and is not back yet (flowLag): that share of the sail is a plate too
    const now = a <= aBest ? FLOW.sail.most * out.luff : out.stall, sep = flowLag(flow, a, travel, Math.max(out.luff, out.stall), FLOW.sail);
    if (sep > now) {
      const x = (sep - now) / (1 - now), sa = Math.sin(a * DEG);
      cl += (Math.min(cl, Math.max(0, 1.35 * sa * Math.cos(a * DEG))) - cl) * x;
      cd += (Math.max(cd, 1.3 * sa * sa) - cd) * x;
    }
  }
  const ab = battens?.aback || 0;
  if (ab) { cl *= 1 - 1.15 * ab; cd += 0.08 * ab; }             // the top cambered the wrong way: it lifts a little to windward, and drags
  const open = Math.max(0, twist), shut = Math.max(0, -twist);
  out.cl = cl * flat * (1 - 0.07 * entry) * (1 - Math.min(0.4, 0.011 * open)) * (1 + 0.004 * shut);
  out.cd = cd + K.kp * out.cl * out.cl + 0.0009 * shut * shut * Math.min(1, Math.abs(cl));
  out.lift = clamp(1 - 0.01 * twist, 0.75, 1.08);
  out.alpha = a;
  out.flog = out.luff * (1 - 0.6 * hold);
  return out;
}

/**
 * Flow that has to catch up (this project's own estimate). The tables are for air, or water, that has settled round the sail or
 * foil. It follows a change of angle only as fast as the stream carries it past, a few chord lengths, and a change quicker than
 * that shakes it off: a sheet worked hard in and out, a helm thrown over at a crawl, sails slatting in a left-over sea. Flow that
 * was off anyway, from a sail that flogged or stalled or a rudder held past its stall, is not back the moment the angle is right
 * again either. Coming back takes chord lengths too, so seconds in light air and a moment in a breeze.
 * m: { a, sep } the angle of attack the flow has settled to (degrees) and the share of it that is off, 0..1.
 * a: the angle of attack now. travel: chord lengths of stream gone past in this step, V dt / chord. off: the share that is off
 * anyway at this angle. lo, hi: the difference it forgives, and the one that shakes off as much as will go (degrees). Returns sep.
 */
export const FLOW = { sail: { follow: 1, mend: 4, most: 0.6, lo: 4, hi: 18 }, foil: { follow: 2, mend: 4, most: 0.6, lo: 8, hi: 24 } };   // chord lengths to follow and to come back; the most that history holds off; a thin sail forgives less than a foil with a round nose
export function flowLag(m, a, travel, off, K) {
  if (m.a == null) m.a = a;
  m.a += (a - m.a) * Math.min(1, travel / K.follow);
  return (m.sep = Math.max(K.most * Math.max(off, step(K.lo, K.hi, Math.abs(a - m.a))), m.sep * (1 - Math.min(1, travel / K.mend))));
}

/** Effective rig height factor (ORC 5.43, figure 5.14): the sails work against the deck close-hauled, and less so when eased. */
export const spanFactor = (awa) => 1.1 * (1.4513 + (0.8 - 1.4513) * step(20, 80, awa));
