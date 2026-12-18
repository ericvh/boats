// The boats on offer. Each lives in its own folder under src/boats/ and its
// index.js exports `build(M)` (see src/boats/README.md). A boat whose folder
// does not exist yet simply shows as "not built yet" in the viewer.

import { importedEntries } from './imported.js';

export const BOATS = [
  { id: 'aura51', name: 'Fountaine Pajot Aura 51', load: () => import('./aura51/index.js') },
  { id: 'fp51fly', name: 'Fountaine Pajot FP51 Fly', load: () => import('./fp51fly/index.js') },
  { id: 'fp48', name: 'Fountaine Pajot FP48', load: () => import('./fp48/index.js') },
  { id: 'windelo54', name: 'Windelo 54, U galley', load: () => import('./windelo54/index.js') },
  { id: 'windelo54l', name: 'Windelo 54, L galley', load: () => import('./windelo54l/index.js') },
  { id: 'balance502', name: 'Balance 502', load: () => import('./balance502/index.js') },
  { id: 'balance464', name: 'Balance 464', load: () => import('./balance464/index.js') },
  { id: 'hh52ocf', name: 'HH52-OCF', load: () => import('./hh52ocf/index.js') },
  { id: 'xquisitex5', name: 'Xquisite X5 Plus', load: () => import('./xquisitex5/index.js') },
  { id: 'xquisitex54', name: 'Xquisite X54′ E-PLUS', load: () => import('./xquisitex54/index.js') },
  { id: 'catalina25', name: 'Catalina 25', load: () => import('./catalina25/index.js') },
  { id: 'j80', name: 'J/80', load: () => import('./j80/index.js') },
  { id: 'melges15', name: 'Melges 15', load: () => import('./melges15/index.js') },
  { id: 'dufour48', name: 'Dufour 48', load: () => import('./dufour48/index.js') },
  { id: 'dufour54', name: 'Dufour 54', load: () => import('./dufour54/index.js') },
  { id: 'beneteau54', name: 'Beneteau Oceanis Yacht 54', load: () => import('./beneteau54/index.js') },
  { id: 'beneteau60', name: 'Beneteau Oceanis Yacht 60', load: () => import('./beneteau60/index.js') },
];

// Boats imported from git repositories into this browser (imported.js) come after the site's own.
for (const e of importedEntries()) if (!BOATS.some((b) => b.id === e.id)) BOATS.push(e);
