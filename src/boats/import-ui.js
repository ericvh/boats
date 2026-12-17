// The "Boats from git" part of the settings, on both pages: import a boat from a repository,
// update one, or remove it. The page reloads on the new boat once it is in.

import { importBoat, removeBoat, saved, rawBase } from './imported.js';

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
.imports .bad { color: #ff9a8a; }
`;

/** Put the importer in el. builtIn: the site's own boats (ids an import may not take). go(id): show that boat. */
export function mountImporter(el, { builtIn, go }) {
  if (!document.getElementById('imports-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'imports-css', textContent: CSS }));
  el.className = 'imports';
  el.innerHTML = `<h3>Boats from git</h3>
    <p>Paste a link to a repository with a boat in it, such as <code>github.com/owner/repo</code> or a folder of one. Its <code>boat.json</code> says what to load; <a href="https://github.com/ericvh/boats/tree/main/boat-template" target="_blank" rel="noopener">boat-template</a> shows how to make one.</p>
    <p><b>This runs that repository's code in this page.</b> Only import boats from people you trust.</p>
    <form><input name="url" placeholder="github.com/owner/repo" aria-label="Repository to import a boat from" autocomplete="off" spellcheck="false"><button>Import</button></form>
    <p class="status" role="status"></p><ul></ul>`;
  const form = el.querySelector('form'), status = el.querySelector('.status'), list = el.querySelector('ul');
  const say = (text, bad) => { status.textContent = text; status.classList.toggle('bad', !!bad); };
  const run = async (url) => {
    let where; try { where = rawBase(url); } catch { return say('That is not a link to a repository.', true); }
    say(`Fetching ${where}boat.json…`);
    for (const b of el.querySelectorAll('button')) b.disabled = true;
    try { const rec = await importBoat(url, builtIn); say(`${rec.name} is in.`); draw(); go(rec.id); }
    catch (e) { console.warn('import:', e); say(e.message || String(e), true); }
    finally { for (const b of el.querySelectorAll('button')) b.disabled = false; }
  };
  const draw = () => {
    list.replaceChildren(...saved().map((b) => {
      const li = document.createElement('li'), name = document.createElement('span'), when = new Date(b.at).toLocaleDateString();
      name.textContent = b.name; name.title = `${b.url}\nfetched ${when}`;
      const small = Object.assign(document.createElement('small'), { textContent: b.sailing ? '' : 'walkthrough only' });
      const show = Object.assign(document.createElement('button'), { textContent: 'Show', onclick: () => go(b.id) });
      const again = Object.assign(document.createElement('button'), { textContent: 'Update', title: 'Fetch it again from the repository', onclick: () => run(b.url) });
      const drop = Object.assign(document.createElement('button'), { textContent: 'Remove', onclick: () => { if (confirm(`Remove ${b.name} from this browser?`)) { removeBoat(b.id); draw(); say(`${b.name} removed. Reload the page to take it off the list of boats.`); } } });
      li.append(name, small, show, again, drop); return li;
    }));
  };
  form.onsubmit = (e) => { e.preventDefault(); const url = form.url.value.trim(); if (url) run(url); };
  draw();
}
