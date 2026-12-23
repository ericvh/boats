// The "Keep a copy" part of the settings, on both pages: save everything to a file or to a GitHub repository of the
// visitor's own, and bring it back from either. Nothing is saved or fetched until a button is pressed.

import { collect, parse, summary, clashes, restore, repoPlace, fetchSaved, commitSaved, FILE } from './backup.js';
import { settings, changeSettings, onSettings } from './settings.js';
import { importBoats } from './boats/imported.js';

const CSS = `
.backup { margin-top: 12px; border-top: 1px solid var(--line, rgba(255,255,255,.15)); padding-top: 10px; font-size: 12.5px; }
.backup h3 { margin: 0 0 6px; font-size: 13px; font-weight: 650; }
.backup p { margin: 0 0 6px; color: var(--dim, #9aa); font-size: 12px; }
.backup .row { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
.backup button { font-size: 12px; padding: 4px 9px; }
.backup label { display: block !important; margin: 6px 0; font-size: 12px; }
.backup input { display: block; box-sizing: border-box; width: 100%; margin-top: 3px; font: inherit; font-size: 12.5px; padding: 5px 7px; border-radius: 7px; border: 1px solid var(--line, #555); background: rgba(0,0,0,.25); color: inherit; }
.backup input[type=file] { display: none; }
.backup summary { cursor: pointer; margin: 8px 0 4px; }
.backup .status, .backup .ask p { color: inherit; overflow-wrap: anywhere; }
.backup .status.bad { color: #ff9a8a; }
.backup .ask { margin: 8px 0; padding: 8px 10px; border: 1px solid var(--line, rgba(255,255,255,.2)); border-radius: 9px; }
.backup .ask[hidden] { display: none; }
.backup ul { margin: 0 0 6px; padding-left: 18px; overflow-wrap: anywhere; }
`;
const SEEN = 'boats.saved';        // the version of the repository's copy this browser last saved or brought back
const day = (d) => (d ? d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'some time ago');

/** Put it in el. builtIn: the site's own boats. imports: whether others may join them. restored(): looks and settings have changed, show them. */
export function mountBackup(el, { builtIn, imports = true, restored = () => {} }) {
  if (!document.getElementById('backup-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'backup-css', textContent: CSS }));
  const box = Object.assign(document.createElement('section'), { className: 'backup' }); el.append(box);
  box.innerHTML = `<h3>Keep a copy</h3>
    <p>Your looks, designs, settings and imported boats are kept in this browser only. Save them to keep them safe, or to have them in another browser or a headset.</p>
    <div class="row"><button type="button" data-a="save">Save everything to a file</button><button type="button" data-a="again" hidden></button><button type="button" data-a="open">Open a saved file</button></div>
    <input type="file" accept=".json,application/json" aria-label="Open a saved file">
    <details><summary>Your own GitHub repository</summary>
      <p>They go into one file there, <code>${FILE}</code>. If the repository is public, anyone can read it, your settings (such as your height) included, and bringing it back needs no token.</p>
      <label>Repository, and a folder in it if you like<input name="repo" placeholder="owner/repo/folder" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Token, to save or if it is private<input name="token" type="password" placeholder="github_pat_…" autocomplete="off" spellcheck="false"></label>
      <p>Make a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a> for this one repository, with <i>Contents: read and write</i> and nothing else. It is kept in this browser and never saved with the rest. <b>The code of a boat you import runs in this page and could read it.</b></p>
      <div class="row"><button type="button" data-a="push">Save to GitHub</button><button type="button" data-a="pull">Bring back from GitHub</button></div>
    </details>
    <p class="status" role="status"></p><div class="ask" hidden></div>`;
  const $ = (q) => box.querySelector(q), status = $('.status'), asked = $('.ask'), file = $('input[type=file]'), repo = $('[name=repo]'), token = $('[name=token]'), DOTS = '••••••••';
  const say = (text, bad, link) => { status.textContent = text; status.classList.toggle('bad', !!bad); if (link) status.append(' ', Object.assign(document.createElement('a'), { href: link, target: '_blank', rel: 'noopener', textContent: 'See it' })); };
  const busy = (on) => { for (const b of box.querySelectorAll('button, input')) b.disabled = on; };
  const work = async (fn) => { busy(true); try { await fn(); } catch (e) { console.warn('keep a copy:', e); say(`That did not work: ${e.message || e}.`, true); } finally { busy(false); } };
  /** Ask something: what (text and nodes) with buttons { text: function }. Any button puts the question away. */
  const ask = (what, buttons) => {
    const row = Object.assign(document.createElement('div'), { className: 'row' });
    for (const [text, fn] of Object.entries(buttons)) row.append(Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: () => { asked.hidden = true; asked.replaceChildren(); if (fn) work(fn); } }));
    asked.replaceChildren(...what.map((w) => (typeof w === 'string' ? Object.assign(document.createElement('p'), { textContent: w }) : w)), row); asked.hidden = false; asked.scrollIntoView({ block: 'nearest' });
  };

  // ---------------------------------------------------------------- bringing a copy back, from wherever it came

  async function bring(text, from) {
    const { cleanLook } = await import('./sail/look.js'), doc = parse(text, cleanLook), what = `${from}${doc.at ? `, saved ${day(doc.at)}` : ''}: ${summary(doc)}.`;
    const go = (mode) => () => {
      const { boats, left } = restore(doc, mode); restored();
      say(left ? `${left} of them found no room in this browser. Forget some designs, then try again.` : mode === 'replace' ? 'It is all back.' : 'What was missing is back.', !!left);
      if (boats.length && imports) offer(boats);
    };
    if (clashes(doc)) ask([what, 'Some of these looks or designs differ from the ones in this browser.'], { 'Use the saved ones': go('replace'), 'Keep mine, add the rest': go('keep'), Cancel: null });
    else ask([what], { 'Bring it back': go('replace'), Cancel: null });
  }
  /** Boats are code: say whose, and import them only on a yes. */
  function offer(boats) {
    const ul = document.createElement('ul'); ul.append(...boats.map((b) => Object.assign(document.createElement('li'), { textContent: `${b.name}: ${b.url}` })));
    ask([`The copy also links to ${boats.length === 1 ? 'a boat' : 'boats'} from git. Importing runs the code in those repositories in this page, so only do it if you trust them.`, ul], {
      [boats.length === 1 ? 'Import it' : 'Import them']: async () => {
        const bad = []; let n = 0;
        for (const b of boats) { say(`Fetching ${b.name}…`); try { await importBoats(b.url, builtIn, b.commit); n++; } catch (e) { console.warn('import:', e); bad.push(`${b.name} (${e.message})`); } }
        say(`${n ? `${n === 1 ? 'One boat is' : `${n} boats are`} in. Reload the page to see ${n === 1 ? 'it' : 'them'} in the list.` : ''}${bad.length ? ` Not imported: ${bad.join('; ')}.` : ''}`.trim(), bad.length > 0);
      }, 'Leave them out': null,
    });
  }

  // ---------------------------------------------------------------- a file

  let handle = null;   // where the browser can write straight back to the same file (Chrome and Edge)
  const text = () => JSON.stringify(collect(), null, 1);
  const write = async (h) => { const w = await h.createWritable(); await w.write(text()); await w.close(); };
  const name = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `boats-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`; };
  $('[data-a=save]').onclick = () => work(async () => {
    const what = summary(collect());
    if (window.showSaveFilePicker) {
      let h; try { h = await showSaveFilePicker({ suggestedName: name(), types: [{ description: 'Saved boats', accept: { 'application/json': ['.json'] } }] }); } catch (e) { if (e.name === 'AbortError') return; }
      if (h) { await write(h); handle = h; $('[data-a=again]').hidden = false; $('[data-a=again]').textContent = `Save again to ${h.name}`; return say(`Saved ${what} to ${h.name}.`); }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text()], { type: 'application/json' })), download: name() }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    say(`Downloaded ${what} as ${a.download}.`);
  });
  $('[data-a=again]').onclick = () => work(async () => { await write(handle); say(`Saved ${summary(collect())} to ${handle.name}.`); });
  $('[data-a=open]').onclick = () => file.click();
  file.onchange = () => { const f = file.files[0]; if (f) work(async () => { try { await bring(await f.text(), f.name); } finally { file.value = ''; } }); };

  // ---------------------------------------------------------------- GitHub

  const show = () => { if (document.activeElement !== repo) repo.value = settings.saveRepo; if (document.activeElement !== token) token.value = settings.saveToken ? DOTS : ''; };
  repo.onchange = () => changeSettings({ saveRepo: repo.value.trim() });
  token.onchange = () => { if (token.value !== DOTS) changeSettings({ saveToken: token.value.trim() }); show(); };
  const place = () => { const P = repoPlace(settings.saveRepo); if (!P) throw new Error('give the repository as owner/repo, with a folder after it if you like'); return P; };
  const key = (P) => `${P.owner}/${P.repo}/${P.folder}@${P.ref || ''}`.toLowerCase();
  const seen = (P) => { try { const v = JSON.parse(localStorage.getItem(SEEN)); return v?.at === key(P) ? v.sha : null; } catch { return null; } };
  const remember = (P, sha) => { try { localStorage.setItem(SEEN, JSON.stringify({ at: key(P), sha })); } catch { /* it will ask next time */ } };

  $('[data-a=push]').onclick = () => work(async () => {
    const P = place(), where = `${P.owner}/${P.repo}`; if (!settings.saveToken) throw new Error('saving needs a token');
    say(`Looking at ${where}…`);
    const there = await fetchSaved(P, settings.saveToken);
    const save = async () => { const doc = collect(); say(`Saving to ${where}…`); const done = await commitSaved(P, settings.saveToken, doc, there); remember(P, done.sha); say(`Saved ${summary(doc)} to ${where}.`, false, done.url); };
    let ours = null; try { ours = there && JSON.parse(there.text); } catch { /* commitSaved says so */ }
    if (ours?.kind !== 'boats.backup' || seen(P) === there.sha) return save();
    say('');
    ask([`${where} already has a copy from ${day(Number.isFinite(Date.parse(ours.at)) ? new Date(ours.at) : null)} that this browser has not seen. Saving puts what is here in its place. The old one stays in the repository's history. To have both, bring it back first.`], { 'Save over it': save, Cancel: null });
  });
  $('[data-a=pull]').onclick = () => work(async () => {
    const P = place(); say(`Fetching from ${P.owner}/${P.repo}…`);
    const there = await fetchSaved(P, settings.saveToken); if (!there) throw new Error(`no ${FILE} was found in ${P.owner}/${P.repo}${P.folder ? `/${P.folder}` : ''}. If it is private, it needs a token that may read it`);
    say(''); remember(P, there.sha); await bring(there.text, `${P.owner}/${P.repo}`);
  });
  onSettings(show); show();
}
