// The "Boats from git" part of the settings, on both pages: import a boat from a repository,
// update one, or remove it. The page reloads on the new boat once it is in.

import { importBoats, removeBoats, saved, rawBase } from './imported.js';

const CSS = `
.imports { margin-top: 12px; border-top: 1px solid var(--line, rgba(255,255,255,.15)); padding-top: 10px; }
.imports h3 { margin: 0 0 6px; font-size: 13px; font-weight: 650; }
.imports p { margin: 0 0 6px; color: var(--dim, #9aa); font-size: 12px; }
.imports form { display: flex; gap: 6px; margin: 6px 0; }
.imports input { flex: 1; min-width: 0; font: inherit; font-size: 12.5px; padding: 5px 7px; border-radius: 7px; border: 1px solid var(--line, #555); background: rgba(0,0,0,.25); color: inherit; }
.imports button { font-size: 12px; padding: 4px 9px; }
.imports ul { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 5px; }
.imports li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; font-size: 12.5px; }
.imports li span { flex: 1 1 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.imports li small { color: var(--dim, #9aa); }
.imports li details { flex: 1 1 100%; }
.imports summary { cursor: pointer; font-weight: 600; }
.imports .bad { color: #ff9a8a; }
`;

/** Put the importer in el. builtIn: the site's own boats (ids an import may not take). go(id): show that boat. */
export function mountImporter(el, { builtIn, go }) {
  if (!document.getElementById('imports-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'imports-css', textContent: CSS }));
  el.className = 'imports';
  el.innerHTML = `<h3>Boats from git</h3>
    <p>Paste a link to a repository with a boat in it, or a fleet of them, such as <code>github.com/owner/repo</code> or a folder of one. Its <code>boat.json</code> or <code>fleet.json</code> says what to load; <a href="https://github.com/ericvh/boats/tree/main/boat-template" target="_blank" rel="noopener">boat-template</a> shows how to make one.</p>
    <p><b>This runs that repository's code in this page.</b> Only import boats from people you trust.</p>
    <form><input name="url" placeholder="github.com/owner/repo" aria-label="Repository to import a boat from" autocomplete="off" spellcheck="false"><button>Import</button></form>
    <p class="status" role="status"></p><ul></ul>`;
  const form = el.querySelector('form'), status = el.querySelector('.status'), list = el.querySelector('ul');
  const say = (text, bad) => { status.textContent = text; status.classList.toggle('bad', !!bad); };
  const run = async (url) => {
    let where; try { where = rawBase(url); } catch { return say('That is not a link to a repository.', true); }
    say(`Fetching ${where}…`);
    for (const b of el.querySelectorAll('button')) b.disabled = true;
    try { const recs = await importBoats(url, builtIn); say(recs.length > 1 ? `${recs.length} boats are in.` : `${recs[0].name} is in.`); draw(); go(recs[0].id); }
    catch (e) { console.warn('import:', e); say(e.message || String(e), true); }
    finally { for (const b of el.querySelectorAll('button')) b.disabled = false; }
  };
  const draw = () => {
    const button = (textContent, title, onclick) => Object.assign(document.createElement('button'), { textContent, title, onclick }), fleets = new Map(), rows = [], here = saved();
    const drop = (boats, what) => { if (confirm(`Remove ${what} from this browser?`)) { removeBoats(boats.map((b) => b.id)); draw(); say(`${what} removed. Reload the page to take ${boats.length > 1 ? 'them' : 'it'} off the list of boats.`); } };
    for (const b of here) { const k = b.fleet?.url; if (!k) rows.push([b]); else if (fleets.has(k)) fleets.get(k).push(b); else { const g = [b]; fleets.set(k, g); rows.push(g); } }
    const boat = (b) => {
      const li = document.createElement('li'), name = document.createElement('span'), when = new Date(b.at).toLocaleDateString();
      name.textContent = b.name; name.title = `${b.url}\nfetched ${when}`;
      const small = Object.assign(document.createElement('small'), { textContent: b.sailing ? '' : 'walkthrough only' });
      li.append(name, small, button('Show', '', () => go(b.id)), button('Update', 'Fetch it again from the repository', () => run(b.url)), button('Remove', '', () => drop([b], b.name))); return li;
    };
    // a fleet folds up under its name, with the same buttons for all of it
    list.replaceChildren(...rows.map((g) => {
      const F = g[0].fleet; if (!F) return boat(g[0]);
      const li = document.createElement('li'), box = document.createElement('details'), top = document.createElement('summary'), inside = document.createElement('ul');
      top.textContent = `${F.name}: ${g.length} boat${g.length > 1 ? 's' : ''}`; top.title = F.url; inside.append(...g.map(boat)); box.append(top, inside);
      li.append(box, button('Update all', 'Fetch the whole fleet again from the repository', () => run(F.url)), button('Remove all', '', () => drop(g, F.name))); return li;
    }));
  };
  form.onsubmit = (e) => { e.preventDefault(); const url = form.url.value.trim(); if (url) run(url); };
  draw();
}
