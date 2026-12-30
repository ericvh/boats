// The boats on offer. Each lives in its own folder under src/boats/ and its
// index.js exports `build(M)` (see src/boats/README.md). A boat whose folder
// does not exist yet simply shows as "not built yet" in the viewer.

import { importedEntries } from './imported.js';

/** Whether visitors may add boats from git. A version of the site for one fleet has a list of its own in place of this one, and no others (tools/club.py). */
export const IMPORTS = true;
/** Where the simulator starts, when its address does not say: a name from PLACES (src/sail/terrain.js), or null for the made-up islands. */
export const START = null;

export const BOATS = [
  { id: 'cruisingcat51', name: 'Cruising cat 51', load: () => import('./cruisingcat51/index.js') },
  { id: 'cruisingcat51fly', name: 'Cruising cat 51, flybridge', load: () => import('./cruisingcat51fly/index.js') },
  { id: 'cruisingcat51b', name: 'Cruising cat 51, B', load: () => import('./cruisingcat51b/index.js') },
  { id: 'cruisingcat48', name: 'Cruising cat 48', load: () => import('./cruisingcat48/index.js') },
  { id: 'cruisingcat46a', name: 'Cruising cat 46, A', load: () => import('./cruisingcat46a/index.js') },
  { id: 'cruisingcat46b', name: 'Cruising cat 46, B', load: () => import('./cruisingcat46b/index.js') },
  { id: 'perfcat54', name: 'Performance cat 54, U galley', load: () => import('./perfcat54/index.js') },
  { id: 'perfcat54l', name: 'Performance cat 54, L galley', load: () => import('./perfcat54l/index.js') },
  { id: 'perfcat50', name: 'Performance cat 50', load: () => import('./perfcat50/index.js') },
  { id: 'perfcat48', name: 'Performance cat 48', load: () => import('./perfcat48/index.js') },
  { id: 'perfcat46', name: 'Performance cat 46', load: () => import('./perfcat46/index.js') },
  { id: 'perfcat52', name: 'Performance cat 52', load: () => import('./perfcat52/index.js') },
  { id: 'perfcat52aft', name: 'Performance cat 52, aft helm', load: () => import('./perfcat52aft/index.js') },
  { id: 'cruisingcat50', name: 'Cruising cat 50', load: () => import('./cruisingcat50/index.js') },
  { id: 'cruisingcat54', name: 'Cruising cat 54', load: () => import('./cruisingcat54/index.js') },
  { id: 'explorercat48', name: 'Explorer cat 48', load: () => import('./explorercat48/index.js') },
  { id: 'mono25', name: 'Monohull 25', load: () => import('./mono25/index.js') },
  { id: 'mono26', name: 'Monohull 26, sport', load: () => import('./mono26/index.js') },
  { id: 'dinghy15', name: 'Dinghy 15', load: () => import('./dinghy15/index.js') },
  { id: 'mono48', name: 'Monohull 48', load: () => import('./mono48/index.js') },
  { id: 'mono54a', name: 'Monohull 54, A', load: () => import('./mono54a/index.js') },
  { id: 'mono54b', name: 'Monohull 54, B', load: () => import('./mono54b/index.js') },
  { id: 'mono60', name: 'Monohull 60', load: () => import('./mono60/index.js') },
];

// Boats imported from git repositories into this browser (imported.js) come after the site's own.
for (const e of importedEntries()) if (!BOATS.some((b) => b.id === e.id)) BOATS.push(e);
