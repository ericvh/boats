// My harbor: which of the boats the visitor wants to see, on both pages. The rest stay out of the lists of boats and, in
// the walkthrough, out of the berths. Kept in the settings as the boats left out, so that a new boat, or one just
// imported, is there until it is taken off.

import { BOATS, IMPORTS } from './boats/registry.js';
import { importBoats } from './boats/imported.js';
import { SAILING } from './sail/specs.js';
import { GROUPS, groupOf } from './sail/groups.js';
import { settings, changeSettings, onSettings } from './settings.js';
import './boats/custom.js';      // puts the visitor's own boats in the list

const CLUB = { name: 'Austin Yacht Club', url: 'github.com/ericvh/ayc-boats' };      // a fleet offered by name to those who have not imported it

const kind = (b) => (b.custom ? 'mine' : groupOf(b.sailing || SAILING[b.id])), ALL = [['mine', 'My boats'], ...GROUPS];      // mine: those made in the customizer (boats/custom.js)
/** Boats by their groups, in order, without the empty ones: [{ id, name, boats }]. */
export const grouped = (boats) => ALL.map(([id, name]) => ({ id, name, boats: boats.filter((b) => kind(b) === id) })).filter((g) => g.boats.length);

let guest = null;
/**
 * The boats in the harbor, group by group. aboard: the id of the boat the visitor is on, or has a link to. If she is not
 * one of them she is let in as a guest, until the page is next opened or another guest takes her place.
 */
export function harbor(aboard, boats = BOATS) {
  const out = new Set(settings.notInHarbor);
  if (out.has(aboard)) guest = aboard;
  return grouped(boats.filter((b) => !out.has(b.id) || b.id === guest)).flatMap((g) => g.boats);
}

/** Fill a <select> with boats under the names of their groups. */
export function fillPicker(select, boats, chosen) {
  select.replaceChildren(...grouped(boats).map((g) => { const o = document.createElement('optgroup'); o.label = g.name; o.append(...g.boats.map((b) => new Option(b.name, b.id))); return o; }));
  if (chosen) select.value = chosen;
}

const CSS = `
.harbor { margin: 0 0 10px; font-size: 12.5px; }
.harbor summary { cursor: pointer; }
.harbor > summary { color: var(--dim, #9aa); }
.harbor > div { margin-top: 6px; padding: 8px 10px; border: 1px solid var(--line, #555); border-radius: 10px; background: rgba(255,255,255,.06); }
.harbor p { margin: 0 0 6px; color: var(--dim, #9aa); font-size: 12px; }
.harbor .group { display: grid; grid-template-columns: auto 1fr; gap: 0 7px; align-items: start; padding: 3px 0; }
.harbor .group summary { font-weight: 600; }
.harbor .group small { color: var(--dim, #9aa); font-weight: 400; }
.harbor .group label { display: flex; gap: 7px; align-items: center; padding: 2px 0; cursor: pointer; }
.harbor input { margin: 2px 0 0; accent-color: var(--accent); }
.harbor .add { margin-top: 6px; padding: 4px 9px; font-size: 12px; }
.harbor p.status:empty { display: none; }
.harbor p.status { margin: 6px 0 0; }
`;

/** Put the choice of boats in el, a <details>. boats: those this page can show. Returns a function that fills it again when boats have come or gone. */
export function mountHarbor(el, boats = BOATS) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const top = make('summary'), box = make('div'); let show = [];
  const tick = (list, on) => { const ids = new Set(list.map((b) => b.id)); changeSettings({ notInHarbor: [...settings.notInHarbor.filter((id) => !ids.has(id)), ...(on ? [] : ids)] }); };
  const box1 = (list, label) => { const c = make('input', { type: 'checkbox' }); if (label) c.setAttribute('aria-label', label); c.onchange = () => { tick(list, c.checked); c.blur(); }; return c; };      // the keys go back to the boat
  const count = (list) => list.filter((b) => !settings.notInHarbor.includes(b.id)).length;
  const fill = () => {
    show = []; box.replaceChildren(make('p', { textContent: 'Tick the boats you want, or a whole group. The boat you are on stays for now.' }));
    for (const g of grouped(boats)) {
      const all = box1(g.boats, `All ${g.name}`), n = make('small'), each = g.boats.map((b) => [b, box1([b])]);
      box.append(make('div', { className: 'group' }, all, make('details', {}, make('summary', {}, `${g.name} `, n), ...each.map(([b, c]) => make('label', {}, c, b.name)))));
      show.push(() => { const k = count(g.boats); all.checked = k > 0; all.indeterminate = k > 0 && k < g.boats.length; n.textContent = `${k} of ${g.boats.length}`; for (const [b, c] of each) c.checked = count([b]) > 0; });
    }
    if (IMPORTS && !boats.some((b) => b.imported?.startsWith(CLUB.url))) {
      const add = make('button', { type: 'button', className: 'add', textContent: `Add the ${CLUB.name} boats` }), said = make('p', { className: 'status' }); said.setAttribute('role', 'status');
      add.onclick = async () => {
        add.disabled = true; said.textContent = `Fetching the boats of ${CLUB.url}…`;
        try { await importBoats(CLUB.url, BOATS); location.reload(); } catch (e) { console.warn('import:', e); said.textContent = e.message || String(e); add.disabled = false; }
      };
      box.append(add, said);
    }
  };
  const draw = () => { top.textContent = `My harbor: ${count(boats)} of ${boats.length} boats`; for (const f of show) f(); };
  el.classList.add('harbor'); el.replaceChildren(top, box); fill(); onSettings(draw); draw(); return () => { fill(); draw(); };
}
