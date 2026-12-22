// Boats that are not this site's own: those imported from a git repository (src/boats/imported.js), and a fleet that the
// native app is built with (native/visionos/tools/bundle.py). Each brings a sailing specification, and polars if she has them.

import { SAILING, LIKE, fitOut } from './specs.js';
import { POLARS } from './polars.js';

/**
 * Make boat `id` one that the simulator sails. polars: { speed, sail }, with, for a boat sold in versions that sail differently
 * (her specification's `variants`), `versions`: a set for each version, by its `polar`. Without polars she goes by those of the
 * boat most like her. She keeps to her own names: a version whose `polar` is another boat's gets her standard polars.
 */
export function adopt(id, sailing, polars) {
  const S = SAILING[id] = fitOut({ ...sailing }), whole = (p) => p?.speed && p?.sail;
  if (whole(polars)) POLARS[id] = polars;
  else LIKE[id] = Object.keys(POLARS).filter((k) => SAILING[k] && !!SAILING[k].mono === !!S.mono).sort((x, y) => Math.abs(SAILING[x].lwl - S.lwl) - Math.abs(SAILING[y].lwl - S.lwl))[0];
  if (S.variants) {
    S.variants = Object.fromEntries(Object.entries(S.variants).map(([option, V]) => [option, Object.fromEntries(Object.entries(V).map(([k, v]) => {
      if (!v.polar) return [k, v];
      const own = polars?.versions?.[v.polar], key = `${id}:${v.polar}`;
      if (whole(own)) { POLARS[key] = own; return [k, { ...v, polar: key }]; }
      const { polar, ...rest } = v; return [k, rest];
    }))]));
  }
  return S;
}

/** What she sails on and by, as her options are set, without making her one of the simulator's: for a boat's figures. */
export function outside(sailing, polars, chosen) {
  if (!sailing) return { spec: null, polars: null };
  let spec = sailing;
  for (const [option, V] of Object.entries(sailing.variants || {})) { const v = Object.hasOwn(V, chosen?.[option]) && V[chosen[option]]; if (v) spec = { ...spec, ...v }; }
  const own = polars?.versions?.[spec.polar] || polars;
  return { spec, polars: own?.speed ? own : null };
}
