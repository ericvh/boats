// What the sailing simulator's physics runs on. The fields are those of src/sail/specs.js in the
// main repository, which has every boat's entry as a worked example.
//
// Mark each number as you would there:  pub = published (say where),  model = read off your own
// 3D model,  est = estimated, because nothing published was found.
//
// Lengths in metres, areas in m2, masses in kg. Sail points are [y, s]: height, then distance
// forward of the stern. Keep the hull lines identical to the ones the model is built from.

import { SPEC, DECK_HALF, KEEL_LINE, N_S, M_S, WATERLINE } from './lines.js';

const sail = (id, name, kind, area, tack, head, clew) => ({ id, name, kind, area, tack, head, clew });

export const SAILING = {
  name: SPEC.name, loa: SPEC.loa,
  displacement: SPEC.displacement + 160,                       // est: light ship plus a crew of two
  mono: true,                                                  // false (or leave out) for a catamaran: see AGENTS.md
  lwl: SPEC.lwl,
  hull: {
    c: 0,
    keelLine: KEEL_LINE, deckHalf: DECK_HALF, nS: N_S, mS: M_S,
    deck: 1.05,                                                // model: mean deck height
    ends: WATERLINE,                                           // model
  },
  kg: -0.2,                                                    // est: centre of gravity above the waterline (negative: below)
  keel: { kind: 'fixed', draft: 1.8, chord: 1.0, s: 4.4 },     // fixed | swing (with draftUp) | board (catamaran daggerboards)
  rudder: { draft: 1.45, chord: 0.32, s: 0.9 },                // spade rudder; add tiller: true for a tiller, or twin: { x: 1.2, cant: 15 } for two, each that far off the centreline and splayed that many degrees
  main: { area: 22.2, neck: [2.55, 5.0], clew: [2.55, 1.4], head: [13.55, 5.0], boomMax: 80 },   // est: P 11.0, E 3.6, some roach. Battens: add battens: { n, full } (how many, and how many of those run right across); without it a monohull's main has four short ones, a catamaran's six right across, and { n: 0 } is a main that rolls into the mast
  headsails: [                                                 // kinds: jib, genoa, code0, gennaker, spinnaker
    sail('genoa', '135% genoa', 'genoa', 28, [1.35, 9.0], [12.0, 5.05], [1.6, 3.6]),
    sail('gennaker', 'Gennaker', 'gennaker', 58, [1.4, 9.6], [12.6, 5.05], [2.4, 2.4]),
  ],
  // phrf: { rating: 180, src: 'where it is published' },     // her PHRF rating, for races between boats of different kinds; add est: true if it is a guess. Without it she is rated from her polars
  windage: { front: 3.2, side: 9.5, y: 0.9 },                  // est: hull, cabin and rig, m2 and the height of their centre
  engine: { n: 1, kw: 15, sep: 0 },                            // n engines of kw each, sep metres apart

  // Monohulls only: where things are on this boat (boat coordinates [t, y, s]).
  // Leave any out to get the Monohull 25's, which suit a boat about 7.5 m long.
  fit: {
    traveller: [0, 0.55, 1.5],                                 // middle of the mainsheet traveller
    track: 0.4,                                                // half its length
    lead: 1.3, leadAft: 2.4,                                   // headsail sheet leads: distance off the centreline, furthest aft
    shroud: [1.32, 2.4, 5.0],                                  // a point on the shroud at about eye height, for the telltale
    roll: 1.2,                                                 // radius of gyration in roll, about 0.4 x beam
    below: [0.25, 2.95],                                       // down below = lower than y and forward of s (for the sound)
  },
};
