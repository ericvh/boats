// A boat's particulars, from what the simulator sails her on: her figures in words, and the scale of her polar diagram.
// The web's Model view (figures.js) and the native app's panel (native/visionos/sim/sim.js) both show them, so nothing here draws.

const m = (v) => `${+v.toFixed(2)} m`, m2 = (v) => `${v < 100 ? v.toFixed(1) : Math.round(v)} m²`, kg = (v) => `${Math.round(v).toLocaleString('en')} kg`;

/** Her figures as rows of [name, value, a note under it]. S: her sailing specification; hull: { loa, beam } from her model. */
export function figures(S, hull = {}) {
  const sails = S.headsails.filter((h) => h.kind !== 'storm'), up = S.main.area + (sails[0]?.area || 0), K = S.keel, sink = S.sink || 0;
  return [
    hull.loa && ['Length overall', m(hull.loa)],
    hull.beam && ['Beam', m(hull.beam)],
    S.lwl && ['Waterline', m(S.lwl)],
    ['Draft', K.draftUp ? `${m(K.draftUp + sink).replace(' m', '')} to ${m(K.draft + sink)}` : m(K.draft + sink), K.draftUp ? (K.kind === 'swing' ? 'keel up, and down' : 'boards up, and down') : sink ? `${Math.round(sink * 100)} cm deeper than light` : ''],
    ['Displacement', kg(S.displacement), S.weighed || ''],
    S.tanks && ['Tanks', `${(S.tanks.fuel + S.tanks.water).toLocaleString('en')} l`, `${S.tanks.fuel} l of fuel, ${S.tanks.water} l of water`],
    ['Mainsail', m2(S.main.area)],
    ...sails.map((h) => [h.name, m2(h.area)]),
    ['Sail area upwind', m2(up), sails[0] ? `main and ${sails[0].name.toLowerCase()}` : 'the mainsail alone'],
    ['Sail area / displacement', (up / (S.displacement / 1025) ** (2 / 3)).toFixed(1), 'upwind sail area over her volume to the power ⅔'],
    S.engine?.kw >= 1 && ['Engine', `${S.engine.n > 1 ? `${S.engine.n} × ` : ''}${S.engine.kw} kW`],
  ].filter(Boolean);
}

/** The rings of a polar diagram: one every `step` knots, out to `rim`, which holds her fastest. P: her polars. */
export function rings(P) {
  const top = Math.max(...P.speed.flat()), step = top <= 9 ? 2 : top <= 14 ? 4 : 5;
  return { step, rim: Math.ceil(top / step) * step };
}
