// A link that opens the simulator with the same boat in the same place. app.js reads it back from the address.

import { START } from '../boats/registry.js';

/** What `at` says for the made-up islands, on a site that starts somewhere else. */
export const ISLANDS = 'islands';

/** The link for what is being sailed now. Built afresh, so nothing else in this page's address (vr, emulate, ...) goes with it. `room`: sailing together (net.js), the room to join. `picture`: the surroundings, if one of SKYBOXES (skybox.js). */
export function shareLink(page, boat, place, room, picture) {
  const u = new URL(page); u.hash = ''; u.search = '';
  u.searchParams.set('boat', boat);
  if (place) { u.searchParams.set('at', `${place.lat.toFixed(4)},${place.lon.toFixed(4)}`); u.searchParams.set('name', place.name); } else if (START) u.searchParams.set('at', ISLANDS);
  if (picture) u.searchParams.set('surroundings', picture);
  if (room) u.searchParams.set('with', room);
  return u.href;
}

/** Hand a link over: the share sheet on a phone or tablet, the clipboard elsewhere. Resolves 'shared', 'copied', 'shown' or 'cancelled'. */
export async function share(url, title) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title, url }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(url); return 'copied'; } catch { /* not a secure page, or not allowed */ }
  prompt('Copy this link:', url); return 'shown';
}
