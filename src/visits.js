// Counting visits to the published site, with Google Analytics.
//
// What is counted: each boat opened, in the walkthrough or the simulator (as a page view, so that the boats are in
// Analytics' list of pages with nothing to set up), and each time someone enters VR. Analytics works out the country
// and the kind of device. What stays out: where someone sails, and the names and addresses of boats they import, which
// are in the page's address; so Analytics is only ever given an address made here.
//
// Nothing is loaded or sent from a copy run elsewhere, nor for a visitor who said no or whose browser asks sites not to
// track them (Global Privacy Control). In Europe, where the law wants a yes before cookies, the visitor is asked first.

const ID = '';                          // the measurement ID, "G-..." (not a secret). Empty: no counting
const HOST = 'ericvh.github.io';        // the only site that counts
const KEY = 'boats.visits';             // the visitor's own choice: 'yes' or 'no'

const live = !!ID && location.hostname === HOST && !navigator.globalPrivacyControl;
const answer = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let given = answer(), started = false, on = false, now = null, sent = '';

/** Whether the visitor seems to be somewhere that wants a yes first, by the clock of their device. If in doubt, ask. */
function mustAsk() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  return /^(Europe\/|Arctic\/|Etc\/|UTC|GMT|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta))/.test(zone);
}
const counting = () => live && (given ? given === 'yes' : !mustAsk());

function gtag() { window.dataLayer.push(arguments); }      // Analytics wants the arguments object itself
function start() {
  if (on) return; on = true; window[`ga-disable-${ID}`] = false;
  if (!started) {
    started = true; window.dataLayer ||= [];
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date()); gtag('set', page());
    gtag('config', ID, { ...page(), send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_path: here() });
    document.head.append(Object.assign(document.createElement('script'), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${ID}` }));
  }
  view();
}
function stop() {
  on = false; window[`ga-disable-${ID}`] = true;
  for (const c of document.cookie.split('; ')) if (c.startsWith('_ga')) document.cookie = `${c.split('=')[0]}=; path=${here()}; max-age=0`;
}

const here = () => location.pathname.replace(/[^/]*$/, '');
/** The page as Analytics is told of it: no place, no name, no link. */
function page() {
  const plain = `${location.origin}${location.pathname}`, from = document.referrer;
  return {
    page_title: now ? `${now.name}: ${now.what}` : 'Boats', page_location: now?.id ? `${plain}?boat=${now.id}` : plain,
    page_referrer: from.startsWith(`${location.origin}/`) ? from.split(/[?#]/)[0] : from,
  };
}
function view() { const p = page(); if (!on || !now || p.page_title === sent) return; sent = p.page_title; gtag('set', p); gtag('event', 'page_view', p); }

/** A boat is on the screen: entry is hers in the list of boats, what is 'walkthrough' or 'simulator'. */
export function boatOpened(entry, what) { now = entry.imported ? { name: 'An imported boat', what } : { id: entry.id, name: entry.name, what }; view(); }

/** Count each time this page goes into VR. */
export function countVR(xr) { xr.addEventListener('sessionstart', () => { if (on) gtag('event', 'enter_vr', page()); }); }

function choose(yes) {
  given = yes ? 'yes' : 'no'; try { localStorage.setItem(KEY, given); } catch { /* asked again next time */ }
  document.getElementById('visits-ask')?.remove(); if (yes) start(); else stop();
}

/** Start counting, or ask first; and put the choice among the settings, in el. */
export function mountVisits(el) {
  if (!live) return;
  const label = document.createElement('label'), box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: counting() }), text = document.createElement('span');
  label.style.cssText = 'display:flex;gap:8px;justify-content:flex-start;align-items:flex-start;margin-top:10px;font-size:12.5px';
  text.innerHTML = 'Count my visits<br><small style="opacity:.7">With Google Analytics and its cookies: the boats opened, not the places sailed.</small>';
  box.onchange = () => choose(box.checked); label.append(box, text); el.append(label);
  if (counting()) return start();
  if (given) return;
  const ask = document.createElement('section'), p = document.createElement('p'), row = document.createElement('div'); ask.id = 'visits-ask'; ask.setAttribute('aria-label', 'Counting visits');
  ask.style.cssText = 'position:fixed;top:16px;right:16px;z-index:20;width:min(330px,calc(100vw - 32px));padding:12px 14px;background:rgba(14,20,26,.92);border:1px solid rgba(255,255,255,.14);border-radius:14px;font-size:13px';
  p.textContent = 'May this site count your visit? It uses Google Analytics, which keeps cookies in your browser. You can change this in Settings.'; p.style.margin = '0 0 10px';
  row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
  for (const [t, yes] of [['No thanks', false], ['Allow', true]]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { box.checked = yes; choose(yes); }; row.append(b); }
  ask.append(p, row); document.body.append(ask);
}
