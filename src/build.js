// Which version of the site this page is running, and whether a newer one has been published.
//
// Publishing writes the version into the page itself (tools/stamp.py) and pins every script to it, so it is what
// is running even when the browser kept an old copy. build.json, always fetched afresh, says what is out now.
// serve.py makes build.json up from the working copy, dated by the last file changed.

const LOOK_EVERY = 10 * 60e3;
let running = null, latest = null, asked = false;
const listeners = new Set();

const [number, commit, time] = (document.querySelector('meta[name=build]')?.content || '').split(' ');
if (time) running = { number: +number, commit, time: +time };

const order = (b) => b.number ?? b.time;
const newer = () => !!running && !!latest && order(latest) > order(running);
const when = (b) => new Date(b.time * 1000).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** A version in words: "Version 57 · a60b07c · 19 Dec 2026, 10:51". */
function say(b) {
  if (!b) return asked ? 'Version unknown' : '';
  return `${b.number ? `Version ${b.number}` : 'Working copy'} · ${b.commit}${b.changed ? ' + changes' : ''} · ${when(b)}`;
}
export const buildText = () => say(running);
/** What to call the newer version that is out, or '' if this is the newest. */
export const newerText = () => (newer() ? (latest.number ? `Version ${latest.number} is out` : 'Files have changed') : '');
export const onBuild = (f) => listeners.add(f);

/** See what is published now. */
async function look() {
  try {
    const r = await fetch('./build.json', { cache: 'no-store' });
    if (r.ok) { latest = await r.json(); running ||= latest; }      // served straight from a working copy: nothing is cached, so this is it
  } catch { /* offline: say what is running */ }
  asked = true; for (const f of listeners) f();
}

/** Load the newer version, with the same boat; vr: carry on in the headset. */
export async function loadNewer(boat, vr = false) {
  const u = new URL(location.href); u.hash = ''; u.searchParams.set('boat', boat); if (vr) u.searchParams.set('vr', '1');
  try { await fetch(u, { cache: 'reload' }); } catch { /* try the page anyway */ }      // replaces the copy of the page the browser keeps
  if (u.href === location.href) location.reload(); else location.href = u.href;
}

/** The line at the foot of the desktop panel. boat(): the id of the boat shown. */
export function mountBuild(el, boat) {
  const text = document.createElement('span'), b = document.createElement('button'); b.type = 'button'; b.onclick = () => { b.disabled = true; loadNewer(boat()); };
  el.replaceChildren(text, b);
  const draw = () => { text.textContent = buildText(); b.hidden = !newer(); b.textContent = `${newerText()}: load it`; };
  draw(); onBuild(draw);
}

look();
setInterval(() => { if (!document.hidden) look(); }, LOOK_EVERY);
document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
