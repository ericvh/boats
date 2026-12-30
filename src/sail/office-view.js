// The race committee's screen (office.js), set out as a club's printed course card: the chart in the middle, with the course on
// it to drag about, and the tables of courses round it in the order of the winds they are for, as on a compass. Beside it are
// the course, the start, what the boats may have, the fleet, hazards, the log and the results. A page over the simulator, for a
// computer or a tablet: there is none of it in a headset. Closed, the sea is there to look at, round whichever boat is chosen.

import { ISLANDS } from './chart.js';
import { shapes } from './screens.js';
import { flagPicture } from './committee.js';
import { CARD, BEATS, STARTS, PREPS, PREP_MEANS, ALLOWS, clock } from './race.js';
import { CLUBS, OWN, clubCourse, courseText, groupsFor, markColour } from './coursecard.js';
import { HAZARDS, SIZES } from './hazards.js';
import { SAILING } from './specs.js';
import { settings, changeSettings } from '../settings.js';
import { voiceRows } from './controls.js';
import { radioButton } from './voice.js';
import { courseOf, toOwn, squareTo, lineLength, beatLength, move, addMark, addLeg, dropLeg, flipSide, ownFinish } from './office.js';
import { chartStars } from './stars-view.js';

const NM = 1852, KN = 0.514444, DEG = Math.PI / 180, FONT = '-apple-system, "Segoe UI", Roboto, sans-serif', deg = (d) => `${String(Math.round(((d % 360) + 360) % 360) % 360).padStart(3, '0')}°`;
/** Boats' colours on the chart, one for each number in the room. */
const COLOURS = ['#c2410c', '#1d4ed8', '#7e22ce', '#0f766e', '#be123c', '#4d7c0f', '#0369a1', '#a16207', '#86198f', '#334155'];
const colour = (id) => COLOURS[(Math.abs(id) - 1) % COLOURS.length];
const FLAGS = { orange: 'Line', blue: 'Finish', class: 'Class', AP: 'Postponed', N: 'Abandoned', X: 'Recall', first: 'General recall', P: 'P', I: 'I', U: 'U', black: 'Black' };
const CSS = `
  #office { position: fixed; inset: 0; z-index: 1; display: grid; grid-template-columns: minmax(330px, 410px) 1fr; background: var(--paper); color: var(--ink); color-scheme: light; --paper: #fdfcf8; --ink: #14202b; --dim: #54616c; --line: #c3c8cb; --accent: #17508f; }
  #office button, #office select { background: #fff; border-radius: 5px; } #office button:hover { background: #e9eff5; } #office button.on, #office button.on:hover { background: var(--accent); border-color: var(--accent); color: #fff; }
  #office .side { overflow: auto; padding: 16px 16px 76px; border-right: 1px solid var(--line); }
  #office .map { display: grid; min-width: 0; min-height: 0; padding: 10px; gap: 8px; grid-template: "h h h" auto "w n e" auto "w p e" 1fr "w s e" auto "f f f" auto / auto 1fr auto; } #office .plot { grid-area: p; position: relative; min-width: 0; min-height: 0; border: 1.5px solid var(--ink); }
  #office .title { grid-area: h; text-align: center; font-size: 17px; font-weight: 700; } #office .title small { display: block; font-size: 12px; font-weight: 400; color: var(--dim); } #office .foot { grid-area: f; margin: 0; font-size: 11.5px; color: var(--dim); text-align: center; }
  #office .ring { display: flex; gap: 8px; min-width: 0; min-height: 0; } #office .ring.n { grid-area: n; justify-content: center; align-items: end; } #office .ring.s { grid-area: s; justify-content: center; align-items: start; } #office .ring.w { grid-area: w; } #office .ring.e { grid-area: e; } #office .ring.w, #office .ring.e { flex-direction: column; justify-content: space-between; } #office .ring:empty { display: none; }
  #office .ring table { width: 196px; font-size: 11.5px; line-height: 1.15; border: 1.5px solid var(--ink); background: #fff; } #office .ring caption { font-size: 11px; line-height: 1.25; padding: 0 2px 2px; text-align: left; color: var(--dim); } #office .ring caption b { color: var(--ink); font-size: 12px; } #office .ring table.now { border-color: var(--accent); box-shadow: 0 0 0 1.5px var(--accent); } #office .ring table.now caption b { color: var(--accent); }
  #office .ring td, #office .ring td:last-child { white-space: nowrap; padding: 0 5px; border: 0; border-top: 1px solid var(--line); text-align: left; } #office .ring td:nth-child(2) { text-align: right; } #office .ring tr:first-child td { border-top: 0; } #office .ring tr:nth-child(even) td { background: #f1f3f2; } #office .ring td button { min-height: 0; font-weight: 700; line-height: 1.3; } #office .ring tr { cursor: pointer; } #office .ring tr:hover td { background: #dce7f2; } #office .ring tr.on td { background: var(--accent); color: #fff; } #office .ring tr.on button { color: #fff; } #office .ring.shut tr { cursor: default; } #office .ring.shut { opacity: .6; } #office canvas.chart { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; display: block; }
  #office .tools { position: absolute; right: 14px; top: 14px; display: flex; gap: 6px; } #office .tools button { white-space: nowrap; background: rgba(255,255,255,.92); min-width: 38px; } #office .tools button.on { background: var(--accent); }
  #office .hint { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); max-width: calc(100% - 28px); padding: 7px 14px; border-radius: 5px; border: 1px solid var(--line); background: rgba(255,255,255,.94); font-size: 13px; pointer-events: none; }
  #office header h1 { font-size: 17px; } #office .clock { font-size: 40px; font-weight: 700; line-height: 1.1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; } #office .state { color: var(--dim); margin: 2px 0 10px; }
  #office .flags { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 12px; min-height: 0; } #office .flags div { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dim); } #office .flags canvas { width: 32px; height: 24px; }
  #office h2 { font-size: 14px; font-weight: 650; margin: 20px 0 8px; padding-top: 14px; border-top: 1px solid var(--line); }
  #office .items button { flex: 0 1 auto; min-height: 32px; padding: 5px 11px; } #office .items button.big { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 650; } #office .items button.stop { border-color: #b3261e; color: #b3261e; }
  #office .row label, #office .row p { margin: 0 0 4px; color: var(--dim); font-size: 12.5px; font-variant-numeric: tabular-nums; } #office .row p.bad { color: #b3261e; } #office .row p.mind { color: #8a5300; }
  #office select { width: 100%; } #office .legs { display: flex; flex-wrap: wrap; gap: 5px; } #office .legs span { display: inline-flex; } #office .legs button { padding: 4px 8px; } #office .legs button:first-child { border-radius: 9px 0 0 9px; } #office .legs button:last-child { border-radius: 0 9px 9px 0; border-left: 0; }
  #office table { width: 100%; border-collapse: collapse; font-size: 13px; font-variant-numeric: tabular-nums; } #office th { text-align: left; font-weight: 500; color: var(--dim); font-size: 12px; padding: 0 6px 4px 0; } #office td { padding: 6px 6px 6px 0; border-top: 1px solid var(--line); vertical-align: top; } #office td:last-child, #office th:last-child { padding-right: 0; text-align: right; }
  #office td button { background: none; border: 0; padding: 0; text-align: left; font-weight: 600; } #office td small { display: block; color: var(--dim); font-weight: 400; } #office tr.on td { background: #dce7f2; } #office i.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; border: 1px solid rgba(18,32,43,.35); } #office .warn { color: #b3261e; }
  #office ol { margin: 0; padding: 0; list-style: none; font-size: 12.5px; max-height: 190px; overflow: auto; } #office li { display: grid; grid-template-columns: 52px 1fr; padding: 2px 0; } #office li span { color: var(--dim); font-variant-numeric: tabular-nums; }
  body.office-on #hud, body.no-boat #dials, body.no-boat #views { display: none; } body.office-on #note { z-index: 2; top: auto; bottom: 26px; }
  @media (max-width: 1240px), (max-height: 760px) { #office .tools .wide, #office .ring, #office .foot { display: none !important; } } @media (min-width: 1241px) and (min-height: 761px) { #office.card .pickcard { display: none; } } body.office-on #credit { z-index: 2; color: #12202b; text-shadow: none; }
  @media (max-width: 760px) { #office { grid-template-columns: 1fr; grid-template-rows: 48vh 1fr; } #office .tools .wide { display: none; } #office .map { grid-row: 1; } #office .side { border: 0; border-top: 1px solid var(--line); } body.office-on #note { top: auto; bottom: 68px; } }`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null && k !== false)); return e; };

export class OfficeView {
  /** app: with office (office.js), layRace, changeRace, gatherFleet and raceDo. */
  constructor(app) {
    Object.assign(this, { app, on: false, t: 9, slow: 9, key: '', at: null, drag: null, placing: false, picked: 0, size: 'big', target: 0, gather: true, everyWind: false, points: new Map(), why: '', rings: {}, plain: false, ringKey: '' });
  }
  /** Is the sea hidden behind it, and not worth drawing? */
  get covers() { return this.on; }
  get office() { return this.app.office; }
  _build() {
    document.head.append(el('style', { textContent: CSS })); const c = (this.canvas = el('canvas', { className: 'chart' })); this.g = c.getContext('2d'); c.setAttribute('aria-label', 'Chart of the race area'); this.clock = el('div', { className: 'clock' }); this.state = el('div', { className: 'state' }); this.state.setAttribute('role', 'status'); this.flags = el('div', { className: 'flags' }); this.body = el('div'); this.hint = el('div', { className: 'hint', hidden: true });
    const tool = (text, title, f) => { const b = el('button', { textContent: text, title, onclick: f }); b.setAttribute('aria-label', title); return b; };
    this.root = el('div', { id: 'office', hidden: true }, el('div', { className: 'side' }, el('header', {}, el('h1', { textContent: 'Race committee' }), el('button', { textContent: 'Invite', title: 'Copy the invitation to this room', onclick: () => this.app.together.invite() }), el('button', { textContent: 'Go sailing', title: 'Stop being the race committee and put your boat back in the water', onclick: () => this.office.resign() })), this.clock, this.state, this.flags, this.body),
      (this.map = el('div', { className: 'map' }, (this.title = el('div', { className: 'title' })), ...['n', 'w', 'e', 's'].map((k) => (this.rings[k] = el('div', { className: `ring ${k}` }))), (this.foot = el('p', { className: 'foot' })), el('div', { className: 'plot' }, c, el('div', { className: 'tools' }, tool('−', 'Zoom out', () => this.zoom(1 / 1.4)), tool('+', 'Zoom in', () => this.zoom(1.4)), tool('Fit', 'Show the whole course and every boat', () => { this.at = null; this.draw(); }), Object.assign(tool('Chart only', 'Put the tables of courses away, for a larger chart', (e) => { this.plain = !this.plain; e.target.textContent = this.plain ? 'Course card' : 'Chart only'; this.fill(true); this.draw(); }), { className: 'wide' }), tool('Watch from the water', 'Close the chart and look at the sea', () => this.show(false))), this.hint))));
    document.body.append(this.root); this._pointer(c);
  }
  show(on) {
    if (on && !this.root) this._build(); if (!this.root) return; this.on = on && this.office.me; this.root.hidden = !this.on; document.body.classList.toggle('office-on', this.on); document.body.classList.toggle('no-boat', this.office.me); if (this.on) { this.at = null; this.key = ''; this.t = this.slow = 9; if (!this.office.draft) this.plan(); } else { this.placing = false; this.office.watch = this.picked > 0 ? this.picked : 0; if (this.office.me && this.app.hud) this.app.hud.page = 'race'; }
    this.app.changed?.();
  }
  update(dt) { if (!this.on) return; if (!this.office.me) return this.show(false); if ((this.t += dt) > 0.1) { this.t = 0; this.draw(); this._top(); } if ((this.slow += dt) > 0.5) { this.slow = 0; this.fill(); } }

  // ---------------------------------------------------------- the course
  get how() { const s = settings; return { beat: s.raceBeat, start: s.raceStart, prep: s.racePrep, allow: [...s.raceAllow], ...(typeof s.raceDamage === 'boolean' ? { damage: s.raceDamage } : s.raceStars ? { damage: false } : {}), ...(s.raceStars ? { stars: true } : {}) }; }
  /** A course off the card, where there is room. */
  plan(card = settings.raceCard) { const was = this.office.draft, no = this.office.plan(card, settings.raceBeat, settings.raceStartAt, settings.raceFinishAt); this.why = no || ''; if (!no && was !== this.office.draft) this.commit(); this.fill(true); }
  /** The course has been changed: if it is laid, the boats have it at once. */
  commit(draft = this.office.draft) { const { app, office } = this, R = app.race; office.draft = draft; if (R.on && !R.over && !this.office.problems.stop.length) app.changeRace(draft, this.how); this.fill(true); this.draw(); }
  /** What the boats may have, or the start, changed. */
  set(change) { changeSettings(change); const R = this.app.race; if (R.on && !R.over) this.app.changeRace(this.laidDraft, this.how); this.fill(true); }
  /** The course that is in the water, whatever has been drawn since. */
  get laidDraft() { const R = this.app.race; return { card: R.how.card, laid: R.laid }; }
  /** A taken-over race: the draft is the course that is laid. */
  _follow() { const R = this.app.race, O = this.office; if (R.on && !this.drag && O.lastN !== R.n && R.n) { O.lastN = R.n; O.draft = this.laidDraft; } }

  // ---------------------------------------------------------- the panel
  _top() {
    const { app } = this, R = app.race, O = this.office, say = (t, s) => { if (this.clock.textContent !== t) this.clock.textContent = t; if (this.state.textContent !== s) this.state.textContent = s; }, n = O.fleet().length, boats = n ? `${n} boat${n > 1 ? 's' : ''} here` : 'No boats here yet', wind = `Wind ${Math.round(app.wx.tws / KN)} knots from ${deg(app.wx.from)}`;
    if (!R.on) say('No race', `${boats}. ${wind}`); else if (R.over) say('Abandoned', `${boats}. ${wind}`);
    else if (R.postponed) say(R.recalled ? 'General recall' : 'Postponed', `${boats}. ${wind}`);
    else { const next = R.seq[R.due], what = next && next.t < 0 && R.t < 0 ? (next.t === -STARTS[R.how.start].warn ? 'warning signal' : next.t === R.prepAt ? 'preparatory signal' : 'next signal') : ''; say(`${R.t < 0 ? '−' : ''}${clock(R.t < 0 ? Math.ceil(-R.t) : R.t)}`, `${R.t < 0 ? `To the start${what ? `, ${clock(Math.ceil(next.t - R.t))} to the ${what}` : ''}` : 'Since the start'}. ${boats}. ${wind}`); }
    const up = R.on ? [...R.flags].filter((f) => FLAGS[f]) : [], key = up.join(); if (key !== this.flagKey) { this.flagKey = key; this.flags.replaceChildren(...up.map((f) => el('div', {}, flagPicture(f), FLAGS[f]))); }
  }
  /** Fill the panel in, if anything on it has changed and nobody is choosing from a list on it. */
  fill(now) {
    if (!this.on || this.app.voice?.pressing) return; this._follow(); this._card(); const list = this.sections(), key = JSON.stringify(list, (k, v) => (typeof v === 'function' ? undefined : v)); if (key === this.key || (!now && document.activeElement?.tagName === 'SELECT' && this.body.contains(document.activeElement))) return; this.key = key;
    const focus = document.activeElement?.dataset?.at, side = this.root.firstChild, top = side.scrollTop; this.acts = {};
    const button = (it, at) => { this.acts[at] = it.act; const b = el('button', { textContent: it.text, title: it.title || '', disabled: !!it.off, className: `${it.on ? 'on ' : ''}${it.big ? 'big ' : ''}${it.stop ? 'stop' : ''}`, onclick: () => this.acts[at]?.() }); b.dataset.at = at; if (it.on != null) b.setAttribute('aria-pressed', String(!!it.on)); if (it.radio) radioButton(b, this.app.voice); return b; };
    this.body.replaceChildren(...list.flatMap((S, i) => [S.head && el('h2', { textContent: S.head }), ...S.rows.map((r, j) => {
      const at = `${S.head}.${r.id ?? j}`; if (r.table) return this._table(r, button, at); if (r.log) return el('ol', {}, ...r.log.map(([t, x]) => el('li', {}, el('span', { textContent: t }), x)));
      const d = el('div', { className: `row${r.small ? ' pickcard' : ''}` }); if (r.label) d.append(el(r.items || r.pick ? 'label' : 'p', { textContent: r.label, className: r.is || '' }));
      if (r.pick) { const s = el('select', { onchange: () => { s.blur(); r.pick(s.value); } }); s.setAttribute('aria-label', r.label); s.dataset.at = at; for (const g of r.groups) s.append(g.name ? el('optgroup', { label: g.name }, ...g.list.map(([v, t]) => el('option', { value: v, textContent: t, selected: v === r.value }))) : el('option', { value: g.list[0][0], textContent: g.list[0][1], selected: g.list[0][0] === r.value })); d.append(s); }
      if (r.legs) d.append(el('div', { className: 'legs' }, ...r.legs.map((l, k) => el('span', {}, button(l[0], `${at}.${k}`), l[1] && button(l[1], `${at}.${k}x`)))));
      if (r.items) d.append(el('div', { className: 'items' }, ...r.items.map((it, k) => button(it, `${at}.${k}`)))); return d;
    })]).filter(Boolean)); if (focus) this.body.querySelector(`[data-at="${escape_(focus)}"]`)?.focus(); side.scrollTop = top;
  }
  _table(r, button, at) {
    return el('table', {}, el('tr', {}, ...r.head.map((h) => el('th', { textContent: h }))), ...r.table.map((q, k) => el('tr', { className: q.on ? 'on' : '' }, ...q.cells.map((c, i) => {
      if (i !== q.name) return el('td', { className: q.warn === i ? 'warn' : '', textContent: c }); const dot = el('i', { className: 'dot' }); dot.style.background = q.colour; const b = button({ text: '', act: q.act, title: 'Show her on the chart' }, `${at}.${k}`); b.append(dot, c); return el('td', {}, b, el('small', { textContent: q.sub }));
    }))));
  }

  /** The course card round the chart: [side, heading, where the signal boat goes, is it for the wind there is, rows]. A club's own tables, or the simulator's race card for each length of beat. */
  _tables() {
    const { app } = this, club = app.buoys?.club, D = this.office.draft, now = club ? groupsFor(club, app.wx.from) : [];
    if (club) return CLUBS[club].groups.map((G) => {
      const [lo, hi] = G.wind, mid = (lo + hi) / 2, side = mid >= 330 || mid < 30 ? 'n' : mid < 145 ? 'e' : mid < 215 ? 's' : 'w';
      return { side, mid, head: `Wind ${deg(lo)} to ${hi === 360 ? '360°' : deg(hi)}`, rc: `RC boat ${G.rc}${G.a ? `, A at ${G.a}` : ''}`, now: now.includes(G), rows: Object.entries(G.courses).map(([code, [nm]]) => { const card = `${club}:${code}`; return { code, nm: nm == null ? '' : nm.toFixed(2), text: courseText(clubCourse(card)), on: D?.card === card, act: () => { changeSettings({ raceCard: card }); this.plan(card); } }; }) };
    });
    return Object.entries(BEATS).map(([k, [name, nm]]) => ({ side: 'n', mid: 0, head: `${name} beat, ${nm} NM`, rc: 'Any wind. RC boat at the right-hand end', now: false, rows: Object.keys(CARD).map((code) => {
      const beat = nm * NM, C = courseOf({ card: code, laid: { from: 0, tws: 12, mid: [0, 0], beat, full: beat, half: 50 } }, app.boat), far = C.path.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - C.path[i][0], q[1] - C.path[i][1]), 0) / NM;
      return { code, nm: far.toFixed(2), text: courseText(C), on: D?.card === code && Math.abs(D.laid.beat - beat) < 1, act: () => { changeSettings({ raceCard: code, raceBeat: k }); this.plan(code); } };
    }) }));
  }
  _card() {
    const { app } = this, club = app.buoys?.club, K = club && CLUBS[club], open = this.office.open, list = this.plain ? [] : this._tables(), key = JSON.stringify([club, open, this.plain, list]); if (key === this.ringKey) return; this.ringKey = key; const first = !this.title.textContent;
    this.root.classList.toggle('card', !this.plain); this.title.replaceChildren(K ? `${K.name} Long Distance Courses` : 'Race committee course card', el('small', { textContent: K ? `${K.where}. ${open ? 'Choose a course for the wind' : 'The course can be changed again if the start is postponed'}` : open ? 'Choose a course, or drag the marks to make your own' : 'The course can be changed again if the start is postponed' }));
    this.foot.textContent = this.plain ? '' : K ? `The tables go round clockwise by the wind they are for, as on a compass. RC boat always upwind of the last mark. s after a mark: leave it to starboard. f: finish. ${Object.entries(K.places || {}).map(([k, v]) => `${k}: A ${v}`).join('. ')}. Not for navigation.` : 'All marks to port. f: finish.';
    const turn = { n: (g) => (g.mid + 180) % 360, e: (g) => g.mid, s: (g) => -g.mid, w: (g) => -g.mid };      // clockwise from the top left
    for (const [k, box] of Object.entries(this.rings)) {
      box.classList.toggle('shut', !open); box.replaceChildren(...list.filter((g) => g.side === k).sort((a, b) => turn[k](a) - turn[k](b)).map((g) => el('table', { className: g.now ? 'now' : '' }, el('caption', {}, el('b', { textContent: `${g.head}${g.now ? ', as now' : ''}` }), el('br'), g.rc), ...g.rows.map((r) => {
        const b = el('button', { textContent: r.code, disabled: !open, title: `Course ${r.code}` }); b.setAttribute('aria-pressed', String(r.on)); return el('tr', { className: r.on ? 'on' : '', onclick: () => this.office.open && r.act() }, el('td', {}, b), el('td', { textContent: r.nm }), el('td', { textContent: r.text }));
      }))));
    }
    if (!first || this.view) this.draw();
  }

  sections() {
    const { app, office: O } = this, R = app.race, D = O.draft, live = R.on && !R.over, open = O.open, out = []; const P = O.problems, C = D && courseOf(D, app.boat);
    out.push({ head: '', rows: this._start(R, live, P) }); if (app.net.id && app.voice) out.push({ head: 'Voice', rows: voiceRows(app, (f) => () => { f(); this.fill(true); }) });
    const course = C ? { head: 'Course', rows: this._course(D, C, P, live, open) } : { head: 'Course', rows: [{ label: this.why || 'No course yet', is: 'bad' }, { items: [{ text: 'Try again', act: () => this.plan() }, { text: 'Windward and back', act: () => { changeSettings({ raceCard: 'W1' }); this.plan(); } }] }] }, fleet = { head: 'Fleet', rows: this._fleet(R) };
    out.push(...(open || R.over ? [course, fleet] : [fleet, course]));
    out.push({ head: 'What the boats may have', rows: this._rules(live) });
    out.push({ head: 'Hazards', rows: this._hazards() });
    if (app.net.isHost) out.push({ head: 'Wind', rows: this._wind() });
    if (O.log.length) out.push({ head: 'Log', rows: [{ log: O.log.slice(-60).reverse().map((e) => [e.t == null ? '' : `${e.t < 0 ? '−' : ''}${clock(e.t)}`, e.text]) }] });
    if (O.results.length || (live && app.standings().some((r) => r.time != null || r.code))) out.push({ head: 'Results', rows: this._results(live) });
    return out;
  }
  _start(R, live, P) {
    const { app } = this, S = STARTS[settings.raceStart], go = (what) => () => { app.raceDo(what); this.fill(true); };
    if (!live) return [...(P.stop.length || this.why ? [] : [{ items: [{ text: R.over ? 'Lay the next race' : 'Lay the course', big: true, off: !this.office.draft, act: () => this.lay() }, { text: 'Bring the fleet to the line', on: this.gather, act: () => { this.gather = !this.gather; this.fill(true); } }] }, { label: 'The boats see the course as soon as it is laid. The start waits, postponed, until you begin the sequence', id: 'n' }]), ...(R.over ? [{ id: 'c', items: [{ text: 'Clear the course away', act: go('stop') }] }] : [])];
    if (R.postponed) return [{ items: [{ text: 'Begin the sequence', big: true, act: go('resume'), title: 'The warning signal follows in a minute' }, { text: 'Bring the fleet to the line', act: () => app.gatherFleet() }] }, { label: `${S.name}: the warning signal comes a minute after you begin`, id: 'n' }, { id: 'e', items: [{ text: 'Abandon', stop: true, act: go('abandon') }, { text: 'Clear the course away', act: go('stop') }] }];
    if (R.t < 0) return [{ items: [{ text: 'Postpone', act: go('postpone') }, { text: 'On to the next signal', off: !R.canSkip, act: go('skip') }, { text: 'Abandon', stop: true, act: go('abandon') }] }];
    const rows = app.standings(), early = rows.filter((r) => r.back), done = rows.length > 0 && rows.every((r) => r.time != null || r.code);
    return [...(early.length ? [{ label: `Over early, and called back: ${early.map((r) => r.name).join(', ')}`, is: 'bad' }] : []), ...(done ? [{ label: 'Every boat has finished or is out', id: 'd' }] : []),
      { id: 'b', items: [...(rows.some((r) => r.next > 0 || r.time != null) ? [] : [{ text: 'General recall', act: go('recall'), title: 'Everyone back for another start (rule 29.2)' }]), done ? { text: 'Finish and keep the results', big: true, act: go('stop') } : { text: 'End the race now', act: go('stop'), title: 'Boats still sailing are scored DNF, and the results are kept' }, { text: 'Abandon', stop: true, act: go('abandon') }] }];
  }
  lay() { if (this.office.problems.stop.length) return; this.app.layRace(this.office.draft, this.how, this.gather); this.office.lastN = this.app.race.n; this.picked = 0; this.at = null; this.fill(true); }

  _course(D, C, P, live, open) {
    const { app, office: O } = this, wx = app.wx, b = app.boat, L = D.laid, own = D.card === OWN, K = clubCourse(D.card), club = app.buoys?.club, Cl = club && CLUBS[club], edit = (f) => () => this.commit(f(O.draft)), rows = [];
    rows.push({ label: `${own ? 'Your own course' : K ? `${CLUBS[K.club].short} course ${K.code}` : `${D.card}: ${CARD[D.card].name.toLowerCase()}`}, ${(C.path.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - C.path[i][0], q[1] - C.path[i][1]), 0) / NM).toFixed(2)} NM. Start line ${Math.round(2 * C.half)} m`, id: 'is' });
    for (const x of P.stop) rows.push({ label: `${x}. Move it before laying the course`, is: 'bad' }); for (const x of P.mind) rows.push({ label: x, is: 'mind' }); if (this.why) rows.push({ label: this.why, is: 'bad' });
    if (!open) return [...rows, { label: 'Drag a mark on the chart to change a leg nobody is sailing yet (rule 33). To change anything else, postpone or call everyone back', id: 'shut' }];
    rows.push({ id: 'card', label: 'Lay one from the card', items: [...Object.keys(CARD).map((k) => ({ text: k, title: CARD[k].name, on: D.card === k, act: () => { changeSettings({ raceCard: k }); this.plan(k); } })), { text: 'My own', on: own, act: edit((d) => toOwn(d, b)) }] });
    if (Cl) rows.push({ id: 'club', small: true, label: `Or from the ${Cl.name}'s card${this.everyWind ? '' : ', for this wind'}`, value: K ? D.card : '', pick: (v) => { if (!v) return; changeSettings({ raceCard: v }); this.plan(v); }, groups: [{ list: [['', 'Choose a course']] }, ...groupsFor(club, this.everyWind ? null : wx.from).map((g) => ({ name: `${deg(g.wind[0])} to ${deg(g.wind[1])}, ${g.rc}`, list: Object.entries(g.courses).map(([code, [nm]]) => [`${club}:${code}`, `${code}: ${courseText(clubCourse(`${club}:${code}`))}${nm ? `, ${nm} NM` : ''}`]) }))] }, { id: 'every', small: true, items: [{ text: 'Every wind', on: this.everyWind, act: () => { this.everyWind = !this.everyWind; this.fill(true); } }] });
    if (!L.fixed) rows.push({ id: 'beat', label: `Mark 1 bears ${deg(L.from)}, ${(L.beat / NM).toFixed(2)} NM from the line`, items: [...Object.entries(BEATS).map(([k, [name, nm]]) => ({ text: name, on: Math.abs(L.beat - nm * NM) < 1, act: () => { changeSettings({ raceBeat: k }); this.commit(beatLength(O.draft, nm * NM)); } })), { text: '−0.05', title: 'Shorter by 0.05 NM', act: edit((d) => beatLength(d, d.laid.beat - 0.05 * NM)) }, { text: '+0.05', title: 'Longer by 0.05 NM', act: edit((d) => beatLength(d, d.laid.beat + 0.05 * NM)) }] });
    else {
      rows.push({ id: 'legs', label: 'Round these in order. Press one to leave it to the other side', legs: [...C.legs.map((m, i) => [{ text: `${m} to ${C.sides[i] === 's' ? 'starboard' : 'port'}`, act: edit((d) => flipSide(d, i, b)) }, { text: '×', title: `Leave out rounding ${i + 1}, mark ${m}`, off: C.legs.length < 2, act: edit((d) => dropLeg(d, i, b)) }])] });
      rows.push({ id: 'add', items: [{ text: this.placing ? 'Click the chart…' : 'Add a mark', on: this.placing, act: () => { this.placing = !this.placing; this.fill(true); } }, ...[...new Set(C.legs)].filter((m) => m !== C.legs.at(-1)).map((m) => ({ text: `Round ${m} again`, act: edit((d) => addLeg(d, m, b)) })), { text: 'A finish line of its own', on: !!L.fin, act: edit((d) => ownFinish(d, !d.laid.fin, b)) }] });
    }
    const fit = Math.round(Math.min(260, Math.max(60, O.lineFor.longest * 7, O.lineFor.fleet * 1.5)));
    rows.push({ id: 'line', label: 'Start line', items: [{ text: 'Square to the wind', off: Math.abs((((L.from - wx.from) % 360) + 540) % 360 - 180) < 1, act: edit((d) => squareTo(d, wx.from)) }, { text: '−10 m', act: edit((d) => lineLength(d, 2 * d.laid.half - 10)) }, { text: '+10 m', act: edit((d) => lineLength(d, 2 * d.laid.half + 10)) }, { text: `${fit} m for this fleet`, on: Math.abs(2 * L.half - fit) < 1, act: edit((d) => lineLength(d, fit)) }] });
    rows.push({ id: 'seq', label: 'Starting sequence', items: Object.entries(STARTS).map(([k, v]) => ({ text: v.name, on: settings.raceStart === k, act: () => this.set({ raceStart: k }) })) });
    if (STARTS[settings.raceStart].flags) rows.push({ id: 'prep', label: `Preparatory flag ${PREPS[settings.racePrep]}: ${PREP_MEANS[settings.racePrep]}`, items: Object.entries(PREPS).map(([k, v]) => ({ text: v, on: settings.racePrep === k, act: () => this.set({ racePrep: k }) })) });
    return rows;
  }
  _rules(live) {
    const on = settings.raceAllow, late = ['engine', 'move'].filter((k) => !on.includes(k)).map((k) => ALLOWS[k].toLowerCase()), dmg = settings.raceDamage;
    const stars = settings.raceStars; return [{ label: `${late.length ? `${late.join(' and ').replace(/^./, (x) => x.toUpperCase())} until the preparatory signal and not after. ` : ''}${live ? 'A change reaches the boats at once' : 'Those not lit are off for every boat from the laying of the course'}`, id: 'n' },
      { id: 'a', items: Object.entries(ALLOWS).map(([k, text]) => ({ text: k === 'hazards' ? 'Hazards of their own' : text, on: on.includes(k), act: () => this.set({ raceAllow: on.includes(k) ? on.filter((x) => x !== k) : [...on, k] }) })) },
      { id: 'd', label: 'Sails can tear and masts come down', items: [['For everyone', true], ['For nobody', false], ['As each has it set', null]].map(([text, v]) => ({ text, on: dmg === v, act: () => this.set({ raceDamage: v }) })) },
      { id: 'b', label: `Bonus stars on the course: a boat that sails through one can send a hazard to another${stars && dmg == null ? '. Nothing breaks, unless you say above that it does' : ''}`, items: [['On', true], ['Off', false]].map(([text, v]) => ({ text, on: stars === v, act: () => this.set({ raceStars: v }) })) }];
  }
  _hazards() {
    const O = this.office, boats = O.fleet().filter((o) => o.x != null), to = boats.some((o) => o.id === this.target) ? this.target : 0, out = [...O.haz].filter(([id]) => boats.some((o) => o.id === id)); if (!boats.length) return [{ label: 'When there are boats here you can send any of the hazards at one of them, or at all' }];
    return [{ id: 'to', label: 'Send it to', items: [{ text: 'Every boat', on: !to, act: () => { this.target = 0; this.fill(true); } }, ...boats.map((o) => ({ text: o.name, on: to === o.id, act: () => { this.target = o.id; this.fill(true); } }))] },
      { id: 'size', label: 'How bad', items: Object.entries(SIZES).map(([k, [text]]) => ({ text, on: this.size === k, act: () => { this.size = k; this.fill(true); } })) },
      { id: 'k', label: 'Each boat meets its own, which the others do not see', items: Object.entries(HAZARDS).map(([k, H]) => ({ text: H.name, act: () => O.hazard(k, to, this.size) })) },
      ...(out.length ? [{ id: 'now', label: `Now: ${out.map(([id, k]) => `${HAZARDS[k].name.toLowerCase()} for ${boats.find((o) => o.id === id).name}`).join(', ')}`, items: [{ text: 'Call them off', act: () => O.hazard('', to) }] }] : [])];
  }
  _wind() { const { app } = this, wx = app.wx, k = Math.round(wx.tws / KN), by = (kn, to) => () => { app.setWind(kn, to); this.fill(true); }; return [{ label: `${k} knots from ${deg(wx.from)}${app.live ? ', following the live weather. Changing it stops that' : ''}. You came first, so the wind is yours to set for everyone`, items: [{ text: '−2 kn', act: by(Math.max(2, k - 2)) }, { text: '+2 kn', act: by(Math.min(45, k + 2)) }, { text: '10° left', act: by(null, (wx.from + 350) % 360) }, { text: '10° right', act: by(null, (wx.from + 10) % 360) }] }]; }

  _fleet(R) {
    const { app, office: O } = this, name = (id) => SAILING[id]?.name || app.boats.find((b) => b.id === id)?.name || id, boats = O.fleet(), order = R.on ? app.standings() : [], racing = R.on && R.t >= 0 && !R.postponed;
    const line = (o) => (o?.x == null ? 'on the way' : o.away ? 'away' : o.line == null || !R.on ? '' : o.line > 0 ? `${Math.round(o.line)} m over` : `${Math.round(-o.line)} m to line`), pick = (id) => () => { this.picked = this.picked === id ? 0 : id; if (this.picked > 0) this.target = this.picked; O.watch = Math.max(0, this.picked); const o = boats.find((q) => q.id === this.picked); if (o?.x != null && this.view && !this._inside(o)) this.at = { x: o.x, z: o.z, k: this.view.k }; this.fill(true); this.draw(); };
    const rated = (id) => { const r = order.find((q) => q.id === id); return r?.scored === 'phrf' ? `, PHRF ${r.phrf}${r.est ? ' est.' : ''}` : ''; }, short = (r) => r.text.replace(/, PHRF -?\d+( est\.)?/, '');      // her rating stands under her name
    const row = (id, place, who, boat, text, warn, kn) => ({ cells: [place, who, text, kn], name: 1, sub: `${name(boat)}${rated(id)}`, colour: colour(id), act: pick(id), on: this.picked === id, warn: warn ? 2 : -1 }), speed = (o) => (o?.x == null || o.away ? '–' : `${o.kn.toFixed(1)}`), seen = new Set();
    const list = order.map((r) => { seen.add(r.id); const o = boats.find((q) => q.id === r.id), pre = r.next < 0 && !r.code; return row(r.id, racing && !pre ? r.place : '', r.name, r.boat, pre ? (r.back ? 'over early' : line(o) || short(r)) : short(r), r.back || (pre && o?.line > 0) || !!r.code || r.owed, speed(o)); });
    for (const o of boats) if (!seen.has(o.id)) list.push(row(o.id, '', o.name, o.boat, R.on ? 'not in this race' : line(o), false, speed(o)));
    if (!list.length) return [{ label: 'No boats here yet. Send them the invitation' }]; const rows = [...(order[0]?.scored === 'phrf' ? [{ label: 'Boats of different kinds: placed on corrected time (PHRF, time on time)', id: 'how' }] : []), { table: list, head: ['', 'Boat', racing ? 'Next' : 'Where', 'kn'], id: 't' }];
    const r = order.find((q) => q.id === this.picked), C = R.course; if (r?.splits?.length && C) rows.push({ label: `${r.name}: ${r.late != null ? `started ${Math.round(r.late)} s after the signal, ` : ''}${r.splits.map((t, i) => `${i < C.legs.length ? `mark ${C.legs[i]}` : 'finish'} at ${clock(t)}`).join(', ')}`, id: 's' });
    if (this.picked > 0 && boats.some((o) => o.id === this.picked)) rows.push({ id: 'w', items: [{ text: `Watch ${boats.find((o) => o.id === this.picked).name} from the water`, act: () => this.show(false) }] }); return rows;
  }
  _results(live) {
    const O = this.office, text = (q, i) => `Race ${i + 1}, ${q.course}\n${q.rows.map((r) => `${r.place}. ${r.name} (${SAILING[r.boat]?.name || this.app.boats.find((b) => b.id === r.boat)?.name || r.boat}): ${r.text}`).join('\n')}`;
    return [...O.results.map((q, i) => ({ id: `r${i}`, label: `Race ${i + 1}, ${q.course}: ${q.rows.map((r) => `${r.place} ${r.name}, ${r.text}`).join('; ')}` })), ...(O.results.length ? [{ id: 'c', items: [{ text: 'Copy the results', act: async () => { try { await navigator.clipboard.writeText(O.results.map(text).join('\n\n')); this.app.say('Results copied.', 4); } catch { prompt('Copy the results:', O.results.map(text).join('\n\n')); } } }] }] : live ? [{ label: 'They are kept here when you end the race' }] : [])];
  }

  // ---------------------------------------------------------- the chart
  /** All there is to see: the course and the boats. */
  _fit(w, h) {
    const O = this.office, C = O.draft && courseOf(O.draft, this.app.boat), pts = [...(C ? [...C.path, C.pin, C.boat, C.F.pin, C.F.boat] : []), ...O.fleet().filter((o) => o.x != null && (!C || Math.hypot(o.x - C.mid[0], o.z - C.mid[1]) < 3 * C.full + 2000)).map((o) => [o.x, o.z])]; if (!pts.length) pts.push([this.app.boat.p[0], this.app.boat.p[2]]);
    const X = pts.map((p) => p[0]), Z = pts.map((p) => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z); return { x: (a + b) / 2, z: (c + d) / 2, k: Math.min((w - 130) / Math.max(200, b - a), (h - 170) / Math.max(200, d - c)) };
  }
  _inside(o) { const V = this.view, x = V.w / 2 + (o.x - V.x) * V.k, y = V.h / 2 + (o.z - V.z) * V.k; return x > 20 && x < V.w - 20 && y > 20 && y < V.h - 20; }
  zoom(by, px, py) { const V = this.view; if (!V) return; const k = Math.min(8, Math.max(0.01, V.k * by)), x = px ?? V.w / 2, y = py ?? V.h / 2, wx = V.x + (x - V.w / 2) / V.k, wz = V.z + (y - V.h / 2) / V.k; this.at = { k, x: wx - (x - V.w / 2) / k, z: wz - (y - V.h / 2) / k }; this.draw(); }
  /** What of the course can be dragged: [what, [x, z], how near in pixels]. */
  _handles(C) { return [...[...new Set(C.legs)].map((m) => [`${m}`, C.marks[m], 18]), ['boat', C.boat, 14], ['pin', C.pin, 14], ['line', C.mid, 14], ...(C.split ? [['finish', C.F.mid, 16]] : [])]; }

  _pointer(c) {
    const spot = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, world = ([x, y]) => [this.view.x + (x - this.view.w / 2) / this.view.k, this.view.z + (y - this.view.h / 2) / this.view.k], O = () => this.office;
    const find = (p) => { const D = O().draft, V = this.view; if (!D) return null; let best = null; for (const [what, q, r] of this._handles(courseOf(D, this.app.boat))) { const d = Math.hypot(V.w / 2 + (q[0] - V.x) * V.k - p[0], V.h / 2 + (q[1] - V.z) * V.k - p[1]); if (d < r && (!best || d < best.d)) best = { what, q, d }; } return best; };
    c.addEventListener('pointerdown', (e) => { if (!this.view) return; e.preventDefault(); c.setPointerCapture(e.pointerId); const p = spot(e); this.points.set(e.pointerId, p); if (this.points.size > 1) { this.drag = null; return; } const H = !this.placing && find(p), no = H && O().held(H.what); if (no) this.app.say(no, 7); this.drag = { p, moved: 0, what: H && !no ? H.what : null, off: H ? [H.q[0] - world(p)[0], H.q[1] - world(p)[1]] : null, from: O().draft, view: { ...this.view } }; });
    c.addEventListener('pointermove', (e) => {
      const p = spot(e), was = this.points.get(e.pointerId); if (!was) { if (this.view) c.style.cursor = this.placing ? 'crosshair' : find(p) ? 'grab' : 'default'; return; }
      if (this.points.size === 2) { const other = [...this.points].find(([id]) => id !== e.pointerId)[1], a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(p[0] - other[0], p[1] - other[1]); this.points.set(e.pointerId, p); if (a > 5) this.zoom(b / a, (p[0] + other[0]) / 2, (p[1] + other[1]) / 2); return; }
      this.points.set(e.pointerId, p); const G = this.drag; if (!G) return; G.moved = Math.max(G.moved, Math.hypot(p[0] - G.p[0], p[1] - G.p[1])); if (G.moved < 4) return;
      if (G.what) { const w = world(p); O().draft = move(G.from, G.what, [w[0] + G.off[0], w[1] + G.off[1]], this.app.boat); this.hint.textContent = this._say(G.what); this.hint.hidden = false; } else this.at = { k: G.view.k, x: G.view.x - (p[0] - G.p[0]) / G.view.k, z: G.view.z - (p[1] - G.p[1]) / G.view.k }; this.draw();
    });
    const up = (e, gone) => {
      const p = this.points.get(e.pointerId); this.points.delete(e.pointerId); const G = this.drag; this.drag = null; this.hint.hidden = true; if (!G || !p) return; const live = this.app.race.on && !this.app.race.over;
      if (gone) { if (G.what) { O().draft = G.from; this.draw(); } return; }
      if (G.moved >= 4) { if (!G.what) return; const no = O().held(G.what), bad = live && O().problems.stop[0]; if (no || bad) { O().draft = G.from; this.app.say(no || `${bad}, so it stays where it was.`, 7); return this.fill(true); } this.why = ''; return this.commit(); }
      if (this.placing) { this.placing = false; if (!O().open) return this.fill(true); const from = O().draft; O().draft = addMark(from, world(p), this.app.boat); const bad = live && O().problems.stop[0]; if (bad) { O().draft = from; this.app.say(`${bad}. Click somewhere deeper.`, 6); return this.fill(true); } return this.commit(); }
      const V = this.view, near = O().fleet().filter((o) => o.x != null).map((o) => ({ o, d: Math.hypot(V.w / 2 + (o.x - V.x) * V.k - p[0], V.h / 2 + (o.z - V.z) * V.k - p[1]) })).sort((a, b) => a.d - b.d)[0]; this.picked = near && near.d < 22 ? near.o.id : 0; if (this.picked) this.target = this.picked; O().watch = this.picked; this.fill(true); this.draw();
    };
    c.addEventListener('pointerup', (e) => up(e, false)); c.addEventListener('pointercancel', (e) => up(e, true));
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * 0.0015), ...spot(e)); }, { passive: false });
  }
  /** Where the thing being dragged is, in words. */
  _say(what) { const C = courseOf(this.office.draft, this.app.boat); if (what === 'line' || what === 'pin' || what === 'boat') return `Start line ${Math.round(2 * C.half)} m, facing ${deg(C.from)}`; if (what === 'finish') return 'Finish line'; const i = C.legs.findIndex((m) => `${m}` === what), a = C.path[i], q = C.marks[what]; return `Mark ${what}: ${deg(Math.atan2(q[0] - a[0], a[1] - q[1]) / DEG)}, ${(Math.hypot(q[0] - a[0], q[1] - a[1]) / NM).toFixed(2)} NM from ${i ? `mark ${C.legs[i - 1]}` : 'the line'}`; }

  draw() {
    const { app, canvas: c, g, office: O } = this, r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = r.width, h = r.height; if (w < 10 || h < 10) return; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const V = (this.view = { ...(this.at || (this.drag && this.view) || this._fit(w, h)), w, h }), put = (x, z) => [w / 2 + (x - V.x) * V.k, h / 2 + (z - V.z) * V.k], R = app.race; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#eef5f9'; g.fillRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round';
    g.save(); g.translate(w / 2, h / 2); g.scale(V.k, V.k); g.translate(-V.x, -V.z); const real = app.place; if (real) g.drawImage(real.map, -real.half, -real.half, 2 * real.half, 2 * real.half); else for (const S of shapes()) { g.fillStyle = S.col; g.fill(S.path); g.strokeStyle = S.d ? 'rgba(52,104,146,.5)' : '#7d6a3c'; g.lineWidth = (S.d ? 1 : 2) / V.k; g.stroke(S.path); } g.restore();
    const text = (t, x, y, size = 13, col = '#12202b', align = 'center', weight = 600) => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    if (real) { let n = 0; for (const o of real.names) { const [x, y] = put(o.x, o.z); if (x < 0 || x > w || y < 0 || y > h || ++n > 14) continue; text(o.text, x, y, 12, o.water ? '#2d5f88' : '#4a3c1c', 'center', 500); } } else for (const o of ISLANDS) { const [x, y] = put(o.x, o.z); if (x > -40 && x < w + 40 && y > -40 && y < h + 40) text(`${o.h} m`, x, y, 12, '#5b4a22'); }
    app.landmarks?.chart(g, put, (x, y) => x > 0 && x < w && y > 0 && y < h, 1.1, 12);
    const C = O.draft && courseOf(O.draft, app.boat), line = (pts, col, lw, dash = []) => { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash); g.beginPath(); pts.forEach((p, i) => { const q = put(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); g.setLineDash([]); }, disc = (q, rad, col, label, ring = '#fff') => { const [x, y] = put(...q); g.beginPath(); g.arc(x, y, rad, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = ring; g.lineWidth = 2; g.stroke(); if (label) { g.fillStyle = /^\d/.test(label) ? '#fff' : '#12202b'; g.font = `700 12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + 0.5); } };
    for (const q of app.buoys?.shown || []) if (!C?.legs.some((m) => `${m}` === q.text)) disc(q.at, 7, markColour(q.text), q.text, 'rgba(18,32,43,.55)');
    const boats = O.fleet().filter((o) => o.x != null); for (const o of boats) { const T = O.tracks.get(o.id); if (!T?.length) continue; const on = this.picked === o.id; g.globalAlpha = this.picked && !on ? 0.25 : 0.75; line([...(on ? T : T.slice(-160)), [o.x, o.z]], colour(o.id), on ? 2.5 : 1.6); g.globalAlpha = 1; }
    if (C) {
      const laid = R.on && !R.over, ink = laid ? 'rgba(90,40,120,.65)' : 'rgba(90,40,120,.45)'; line(C.path, ink, 1.8, laid ? [] : [7, 6]);
      C.path.slice(1).forEach((q, i) => { const p = C.path[i], A = put(...p), B = put(...q), l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 60) return; const x = A[0] + (B[0] - A[0]) * 0.42, y = A[1] + (B[1] - A[1]) * 0.42; g.save(); g.translate(x, y); g.rotate(Math.atan2(B[1] - A[1], B[0] - A[0])); g.fillStyle = 'rgba(90,40,120,.85)'; g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.restore(); });
      line([C.pin, C.boat], '#d5501f', 4); if (C.split) line([C.F.pin, C.F.boat], '#1f5fd5', 4); if (C.split) for (const q of [C.F.pin, C.F.boat]) disc(q, 5, '#1f5fd5'); disc(C.mid, 4, '#d5501f'); disc(C.pin, 7, '#ff8a3a'); const [bx, by] = put(...C.boat); g.save(); g.translate(bx, by); g.rotate(C.from * DEG); g.fillStyle = '#1d3557'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(6, -2); g.lineTo(6, 9); g.lineTo(-6, 9); g.lineTo(-6, -2); g.closePath(); g.fill(); g.stroke(); g.restore();
      for (const m of new Set(C.legs)) disc(C.marks[m], 11, markColour(`${m}`), `${m}`);
    }
    chartStars(g, app.stars, put, 9);
    for (const o of boats) {
      const [x, y] = put(o.x, o.z), on = this.picked === o.id, s = Math.max(1, Math.min(2.2, (o.lwl * V.k) / 16)); g.save(); g.translate(x, y); g.rotate(o.heading * DEG); g.scale(s, s); g.globalAlpha = o.away ? 0.5 : 1; g.fillStyle = colour(o.id); g.strokeStyle = on ? '#12202b' : '#fff'; g.lineWidth = (on ? 2.6 : 1.5) / s; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(6, -1, 4, 8); g.lineTo(-4, 8); g.quadraticCurveTo(-6, -1, 0, -10); g.fill(); g.stroke(); g.restore();
      text(`${o.name}${o.away ? ' (away)' : ''}`, x + 14 * s, y - 9, 13, colour(o.id), 'left', on ? 750 : 600); if (o.haz) text(HAZARDS[o.haz].name, x + 14 * s, y + 7, 11.5, '#b3261e', 'left');
    }
    // the wind, and the scale
    g.save(); g.translate(40, w < 520 ? 92 : 44); g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fillStyle = 'rgba(255,255,255,.88)'; g.fill(); g.rotate(app.wx.from * DEG); g.fillStyle = '#1b6fb0'; g.beginPath(); g.moveTo(0, 20); g.lineTo(9, 3); g.lineTo(3, 5); g.lineTo(3, -20); g.lineTo(-3, -20); g.lineTo(-3, 5); g.lineTo(-9, 3); g.closePath(); g.fill(); g.restore(); text(`${Math.round(app.wx.tws / KN)} kn ${deg(app.wx.from)}`, ...(w < 520 ? [74, 92] : [74, 44]), 13, '#12202b', 'left');
    const step = [10, 20, 50, 100, 185.2, 463, 926, 1852, 3704, 9260].find((m) => m * V.k > 70) || 18520, L = step * V.k, y0 = h - 22; g.strokeStyle = '#12202b'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, y0 - 6); g.lineTo(16, y0); g.lineTo(16 + L, y0); g.lineTo(16 + L, y0 - 6); g.stroke(); text(step < 180 ? `${step} m` : `${+(step / NM).toFixed(2)} NM`, 16 + L / 2, y0 - 12, 12);
  }
}
const escape_ = (s) => globalThis.CSS.escape(s);
