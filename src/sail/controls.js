// Every control of the simulator, described once. The desktop panel and the in-headset menu both draw from this list.
// A page is a list of rows { label, items: [{ text, act, on }] }; `on` marks the choice in force. A row with slide: [one end, the other]
// is a slider, its items the places it can stand at; a menu that has no sliders shows them (or every other one) as buttons.

import { HEIGHTS, PERIODS, lengthOf } from './weather.js';
import { REEFS, CREW, wrap } from './boat.js';
import { settings, changeSettings, heightText, TALES } from '../settings.js';
import { bestPole } from './aero.js';
import { GALE } from './crew.js';
import { goVR } from '../xrui.js';
import { grouped } from '../harbor.js';
import { HULLS, STRIPES, BOTTOMS, DEFAULT } from './look.js';
import { CLOTHS } from './rig.js';
import { crewRows } from './crew-page.js';
import { KINDS } from '../feedback.js';
import { optionOn, setOption } from '../options.js';
import { SAILING } from './specs.js';
import { BOTTOMS as GROUND } from './moor.js';
import { CLARITY } from './sea.js';
import { HAZARDS, SIZES, details } from './hazards.js';
import { CARD, BEATS, STARTS, PREPS, PREP_MEANS, ALLOWS, allowText } from './race.js';
import { Voice } from './voice.js';
import { CLUBS, clubCourse, courseText, groupsFor, cardName } from './coursecard.js';

let everyWind = false;      // the Race page lists the club's courses for every wind, not only for this one

/** Where the slider for the crew's weight can stand: shares of the waterline from the stern. */
const SPOTS = Array.from({ length: Math.round((CREW.fwd - CREW.aft) / 0.05) + 1 }, (_, i) => +(CREW.aft + i * 0.05).toFixed(2));
/** How she trims, from how far her bow is down on average, degrees. */
const trimText = (down) => (Math.abs(down) < 0.25 ? 'She trims level' : `Her bow is ${Math.abs(down).toFixed(1)}° ${down > 0 ? 'down' : 'up'}`);

const near = (a, b, tol) => Math.abs(a - b) < tol, cap = (t) => t[0].toUpperCase() + t.slice(1);
/** Buttons in rows of n. */
const rowsOf = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

let looking = null;      // the group of boats the Boat page has open, if the visitor has asked for another than their own boat's: [the boat they were on, the group]
/** The boats of the harbor, to change to: the groups, and the boats of one of them, as a headset's menu has no room for all at once. */
function boatRows(app, b, go) {
  const groups = grouped(app.harbor), asked = looking?.[0] === b.id && looking[1], open = groups.find((g) => g.id === asked) || groups.find((g) => g.boats.some((k) => k.id === b.id)) || groups[0];
  return [
    ...(groups.length > 1 ? [{ label: 'Boats in my harbor', items: groups.map((g) => ({ text: g.name, on: g === open, act: go(() => { looking = [b.id, g.id]; }) })) }] : []),
    ...rowsOf(open.boats.map((k) => ({ text: k.name, on: k.id === b.id, act: go(() => app.load(k.id)) })), open.boats.length > 8 ? 4 : 2).map((items, i) => ({ label: i ? '' : open.name, items })),
  ];
}

export const PAGES = [['sail', 'Sail'], ['trim', 'Trim'], ['shape', 'Shape'], ['anchor', 'Anchor'], ['storm', 'Storm'], ['race', 'Race'], ['weather', 'Weather'], ['life', 'Sea life'], ['hazards', 'Hazards'], ['sky', 'Sky'], ['lights', 'Lights'], ['place', 'Place'], ['together', 'Together'], ['boat', 'Boat'], ['crew', 'Crew'], ['look', 'Look'], ['view', 'View'], ['report', 'Report']];
/** Pages shown now: Report only with the developer setting on. */
export const pagesNow = () => PAGES.filter(([id]) => id !== 'report' || settings.developer);

/** What is broken, and what can be done about it. Empty when nothing is. */
function damageRows(b, crew, go) {
  const D = b.damage, M = D.mast, S = b.spec, fix = { text: 'Mend everything', act: go(() => { const down = !!D.mast; D.mend(); if (down) crew.makeSail(); }) }; if (!D.any) return [];
  if (M) return [{ label: D.fouled ? (M.cutting ? `Cutting the wreckage away, ${Math.floor(M.cut * 10) * 10}%` : 'The mast is over the side. Until it is cut away it drags, pounds the hull and keeps the engines off') : 'She has lost her mast', items: [D.fouled ? { text: 'Cut it away', big: true, on: M.cutting, act: go(() => D.cutAway()) } : { text: D.juryUp ? 'Jury sail down' : 'Jury rig', on: D.juryUp, act: go(() => { D.juryRig(); if (D.juryUp) { b.c.autoTrim = true; crew.holdWind(125); } }) }, ...(!D.fouled && S.engine.kw > 0 ? [{ text: 'Motor', on: b.c.throttle[0] > 0, act: go(() => { b.c.throttle[0] = b.c.throttle[1] = b.c.throttle[0] > 0 ? 0 : 0.6; }) }] : []), fix] }];
  const torn = [...(D.main.torn ? [['Mainsail', D.main]] : []), ...(D.trysail.torn ? [['Trysail', D.trysail]] : []), ...D.heads.map((k, i) => [S.headsails[i].name, k]).filter(([, k]) => k.torn)], up = (D.main.torn && b.c.mainUp > 0 && !b.c.trysail) || (D.trysail.torn && b.c.trysail) || D.heads[crew.want]?.torn;
  return [{ label: `Torn: ${torn.map(([n, k]) => `${n.toLowerCase()}${k.mend ? `, ${Math.floor(k.mend * 10) * 10}% mended` : ''}`).join('; ')}`, items: [{ text: 'Take it down and mend it', on: !up, act: go(() => crew.mendSails()) }, fix] }];
}

/** The weed she has picked up, and the ways to be rid of it. Empty when she is clean. */
function weedRows(b, crew, go) {
  const W = b.weed, S = b.spec, kn = Math.abs(b.out.bsp || 0), J = W.clearing && W.job; if (!W.any) return []; const astern = b.c.throttle[0] < 0;
  return [{ label: `Weed on ${W.list}. ${J ? `The crew are pushing it off the ${J[0] === 'prop' ? 'propeller' : J[0]}` : `It drags until it is cleared. The crew can reach the rudder below 6 knots, the rest once she has all but stopped${S.engine.kw > 1 ? '; going astern washes it off' : ''}`}`, items: [
    { text: 'Clear it', big: true, on: W.clearing, act: go(() => W.clear()) }, ...(kn > 1.5 || crew.want >= 0 ? [{ text: 'Sails down', on: !b.c.mainUp && crew.want < 0, act: go(() => crew.furlAll()) }] : []),
    ...(S.engine.kw > 1 ? [{ text: astern ? 'Stop engines' : 'Go astern', on: astern, act: go(() => { b.c.throttle[0] = b.c.throttle[1] = astern ? 0 : -0.6; }) }] : [])] }];
}

/** Who the race committee is, and the way to be it. */
function committeeRow(app, go) {
  const O = app.office, other = O.other; if (O.me) return [{ label: 'You are the race committee. Your boat is out of the water while you are', items: [{ text: 'Committee screen', big: true, act: go(() => app.officeView.show(true)) }, { text: 'Go sailing again', act: go(() => O.resign()) }] }];
  if (other) return [{ label: `${app.together.runner()} is the race committee, and sets the course and the starts`, items: app.net.isHost ? [{ text: 'Take over from them', act: go(() => O.take()) }] : [] }];
  return [{ label: 'Race committee: one of you can lay the course, start the races and follow them on a chart, without a boat in the water. With nobody at it, the host runs the races', items: [{ text: O.asking ? 'Asking the host…' : 'Be the race committee', act: go(() => O.take()) }] }];
}

/** Crew (mates.js): whose boat this is, or who is aboard her, for the top of the Together page. */
function mateRows(app, go) {
  const M = app.mates; if (!M) return []; if (M.asking) return [{ label: `Asking ${app.together.called(M.skipper)}…`, items: [] }];
  if (M.aboard) return [{ label: `You are crew on ${M.skipper ? app.together.called(M.skipper) : 'a friend'}’s boat${M.skipper ? '' : ', whose line has gone. Waiting for it'}${M.ready ? '' : '. Coming aboard'}. Steer, trim and reef as you would your own`, items: [{ text: 'Back to my own boat', big: true, act: go(() => M.leave()) }] }];
  if (app.office.me) return []; return [...M.list.map((id) => ({ label: `${app.together.called(id)} is aboard as crew`, items: [{ text: 'Put ashore', act: go(() => M.dismiss(id)) }] })), { label: 'May friends come aboard your boat as crew? They can steer, trim and reef her', items: [['Yes', true], ['No', false]].map(([text, v]) => ({ text, on: settings.takeCrew === v, act: go(() => changeSettings({ takeCrew: v })) })) }];
}
/** Pages that are the skipper's to see to while you are crew on a friend's boat, and what is there. */
const SKIPPERS = { anchor: 'the anchor and the moorings', storm: 'the storm sails and the drogue', hazards: 'the hazards', boat: 'the boat and her options', look: 'her paint and sails', life: 'the sea life' };

/** Voice, and the radio, for the Together page and the race committee's screen (office-view.js). radio: the button is held to talk (voice.js press, tap). */
export function voiceRows(app, go) {
  const V = app.voice; if (!Voice.can) return [{ label: 'Voice needs a secure (https) page and a browser with WebRTC', items: [] }];
  if (V.state !== 'on') return [{ label: V.state === 'asking' ? V.text : 'Voice: boats nearby hear you from where you lie, fainter the further off, and the radio reaches everyone. Browsers talk straight to each other, so the others here could learn your internet address. Going into VR? Turn it on first', items: V.state === 'asking' ? [] : [{ text: 'Turn voice on', big: true, act: go(() => V.start()) }] }];
  return [{ label: `${V.talking ? V.text : app.onAir() || V.text}. Hold Radio${app.player.inXR ? '' : ', or the full stop key,'} to talk to everyone, or tap it to start and again to stop`, items: [{ text: 'Radio', on: V.held, big: true, radio: true, act: go(() => V.talk(!V.held)) }, { text: 'Nearby boats hear me', on: V.open, act: go(() => V.setOpen(!V.open)) }, { text: 'Turn voice off', act: go(() => V.stop()) }] }];
}

/** What is all round: drawn, or a picture (skybox.js). On the Sky page and the Place page; the native app has no pictures. */
const around = (app, go) => (app.surroundings ? [{ label: app.sky.box ? 'Surroundings: a picture, with its own sun and clouds. No land to run into; the chart still shows it' : 'Surroundings: drawn, or a picture all round', items: [['Drawn', 'drawn'], ...Object.entries(app.surroundings).map(([id, B]) => [B.name, id])].map(([text, id]) => ({ text, on: app.around === id, act: go(() => app.setSurroundings(id)) })) }] : []);

/** The bonus star this boat holds, and whom to send what is in it (stars.js). */
function starRows(app, go) {
  const S = app.stars; if (!S?.on) return []; if (!S.sailing) return app.race.on && !app.race.over && !app.race.code ? [{ label: '★ Bonus stars are out. They count once you have started', items: [] }] : []; if (S.pending) return [{ label: `★ On its way to ${app.together.called(S.pending.to)}`, items: [] }];
  if (!S.has) return [{ label: `★ Bonus stars are out: sail through one for a hazard to send${S.safe > 0 ? '. Nobody can send you one for the moment' : ''}`, items: [] }];
  const list = S.targets, first = S.next?.id; return [{ label: `★ You hold ${HAZARDS[S.has.kind].a} (${SIZES[S.has.size][0].toLowerCase()}). ${list.length ? 'Send it to' : S.nobody}`, items: list.map((t) => ({ text: `${t.place} ${t.name}${t.why ? ` (${t.why})` : ''}`, big: t.id === first, act: go(() => (t.ok ? S.send(t.id) : app.say(`${t.name} cannot be sent one just now.`, 4))) })) }];
}

export function rows(page, app) {
  const b = app.boat, c = b.c, S = b.spec, crew = app.crew, wx = app.wx, o = b.out, go = (f) => () => { f(); app.changed(); }, mate = app.mates?.aboard;
  if (mate && SKIPPERS[page]) return [{ label: `You are crew on this boat. ${app.mates.skipper ? app.together.called(app.mates.skipper) : 'Her skipper'} sees to ${SKIPPERS[page]}`, items: [] }];
  if (page === 'sail') {
    const twa = Math.abs(o.twa), steer = (a) => go(() => crew.holdWind(a)), held = c.helm === 'wind' ? Math.abs(c.target) : null, { up, down } = app.best();
    const board = (name, i) => ({ label: `${name}, ${(i == null ? b.draftNow : b.draft(i)).toFixed(1)} m deep`, items: [['Down', 1], ['Half', 0.5], ['Up', 0]].map(([text, v]) => ({ text, on: (i == null ? c.boards : [c.boards[i]]).every((k) => near(k, v, 0.01)), act: go(() => crew.board(i, v)) })) });
    const hurt = mate ? [] : [...damageRows(b, crew, go), ...weedRows(b, crew, go)], boards = !crew.hasBoards ? [] : S.mono ? [board(S.keel.kind === 'board' ? 'Daggerboard' : 'Swing keel', null)] : [board('Both daggerboards', null), board('Port board', 0), board('Starboard board', 1)];
    return [
      ...hurt,
      { label: `Helm${c.helm === 'hand' && app.mates?.helmText ? `: ${app.mates.helmText}` : ''}`, items: [
        { text: 'I steer', on: c.helm === 'hand' && !app.mates?.helmText, act: go(() => crew.hand()) },
        { text: 'Pilot: course', on: c.helm === 'heading', act: go(() => crew.holdCourse()) },
        { text: 'Pilot: wind', on: c.helm === 'wind', act: go(() => crew.holdWind()) },
      ] },
      { label: c.helm === 'heading' ? `Course ${Math.round(c.target)}°` : c.helm === 'wind' ? `Wind angle ${Math.round(Math.abs(c.target))}°` : 'Adjust', items: [-10, -2, 2, 10].map((d) => ({ text: `${d > 0 ? '+' : '−'}${Math.abs(d)}°`, act: go(() => crew.nudge(d)) })) },
      { items: [{ text: twa < 90 ? 'Tack' : 'Gybe', big: true, act: go(() => crew.turn()) }] },
      { label: 'Point of sail', items: [['Upwind', up], ['Reach', 90], ['Broad reach', 125], ['Downwind', down]].map(([text, a]) => ({ text, on: held != null && near(held, a, 1), act: steer(a) })) },
      ...boards,
      { label: 'Engines', items: [['Astern', -0.5], ['Stop', 0], ['Half', 0.5], ['Full', 1]].map(([text, t]) => ({ text, on: near(c.throttle[0], t, 0.01), act: go(() => { c.throttle[0] = c.throttle[1] = t; }) })) },
    ];
  }
  if (page === 'together') {
    const T = app.together, N = app.net, rc = app.office, name = { label: `Your name to the others: ${settings.sailor || app.look?.s.name || 'none, so they see a number'}`, items: [{ text: 'Change it', act: go(() => T.rename()) }] };
    if (!T.can) return [{ label: 'Sailing together needs a relay to pass word between the boats, and this copy of the site has none yet. The README says how to set one up', items: [] }];
    if (!N.room) return [{ label: 'Sail with up to nine other boats: the same place, wind and sky, each of you in a boat of your own. Start, then send the others the link', items: [{ text: 'Sail together', big: true, act: go(() => T.start()) }, { text: 'Run a race for others', act: go(() => T.start(true)) }] }, name];
    const seen = app.others.seen(), shown = new Set(seen.map((o) => o.id)), rest = [...N.peers.values()].filter((p) => !shown.has(p.id)), n = N.peers.size, M = app.mates, mates = rest.filter((p) => M?.crewing(p.id)), afar = rest.filter((p) => !mates.includes(p) && !(mate && p.id === M.skipper)), V = app.voice, by = { calling: ', voice on its way', direct: ', voice on', relayed: ', voice on through the TURN server', '': V.state === 'on' ? ', no voice' : '' }, bearing = (o) => Math.round(((Math.atan2(o.x - b.p[0], b.p[2] - o.z) * 180) / Math.PI + 360) % 360);
    return [
      { label: N.state !== 'on' ? 'Joining…' : !n ? 'Nobody else is here yet. Send them the invitation' : `Sailing with ${n} other${n > 1 ? 's' : ''}. ${N.isHost ? 'You set' : `${T.leader()} sets`} the wind, the sky and the place for everyone`, items: [{ text: 'Copy the invitation', act: go(() => T.invite()) }, { text: 'Leave', act: go(() => T.leave()) }] }, ...(N.state === 'on' ? mateRows(app, go) : []), ...(mate ? [] : committeeRow(app, go)),
      ...(N.via === 'backup' ? [{ label: 'This room is on the public backup server, because our own did not answer. What you send is sealed with the invitation. Voice works only where networks let browsers talk straight to each other', items: [] }] : []),
      ...(N.state === 'on' ? voiceRows(app, go) : []),
      ...seen.map((o) => ({ label: `${o.name}, ${o.boat}${o.standIn ? ' (standing in for a boat this browser does not have)' : ''}: ${o.far < 300 ? `${Math.round(o.far)} m` : `${(o.far / 1852).toFixed(1)} nm`} away at ${String(bearing(o)).padStart(3, '0')}°${o.away ? ', away from the helm' : `, ${o.kn.toFixed(1)} kn`}${by[V.with(o.id)]}`, items: mate ? [] : [{ text: 'Go alongside', act: go(() => T.alongside(o.id)) }, ...(!rc.me && M?.takes(o.id) ? [{ text: 'Go aboard as crew', act: go(() => M.board(o.id)) }] : [])] })),
      ...mates.filter((p) => M.crewing(p.id) !== N.id).map((p) => ({ label: `${T.called(p.id)}: crew on ${M.crewing(p.id) === M.skipper ? 'this boat, with you' : `${T.called(M.crewing(p.id))}’s boat`}`, items: [] })),
      ...afar.map((p) => ({ label: `${p.me?.name || `Boat ${p.id}`}: ${p.me ? 'on the way here' : 'arriving'}`, items: [] })),
      name,
    ];
  }
  if (page === 'race') {
    const R = app.race, pick = (label, key, list) => ({ label, items: list.map(([text, v]) => ({ text, on: settings[key] === v, act: go(() => changeSettings({ [key]: v })) })) }), card = Object.entries(CARD), time = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '–');
    const again = { text: 'Race', big: true, act: go(() => app.startRace()) }, aids = { label: 'Aids: a beam over the next mark, a band along the line', items: [['Show', true], ['Hide', false]].map(([text, v]) => ({ text, on: settings.raceAids === v, act: go(() => changeSettings({ raceAids: v })) })) };
    const F = app.fleetRace(), led = !!F && F.mine && !F.runs, guest = app.net.id > 0 && !app.office.runs, who = app.together.runner(), table = F?.mine ? app.standings() : [], fleet = F?.mine ? [{ label: `The fleet${table[0]?.scored === 'phrf' ? ', on corrected time (PHRF, time on time)' : ''}: ${table.map((r) => `${r.place} ${r.name}, ${r.text}`).join('; ')}`, items: [] }] : [];      // led: in a race the host runs
    const allowed = settings.raceAllow, keys = Object.keys(ALLOWS), may = (k) => ({ text: ALLOWS[k], on: allowed.includes(k), act: go(() => changeSettings({ raceAllow: allowed.includes(k) ? allowed.filter((x) => x !== k) : [...allowed, k] })) });
    const late = ['engine', 'move'].filter((k) => !allowed.includes(k)).map((k) => ALLOWS[k].toLowerCase());
    const allow = app.net.id ? [{ label: `Racing the others, allowed: ${allowed.length ? allowed.map((k) => ALLOWS[k].toLowerCase()).join(', ') : 'none of these'}${late.length ? `; ${late.join(' and ')} only until the preparatory signal` : ''}`, items: keys.slice(0, 3).map(may) }, { label: '', items: keys.slice(3).map(may) }] : [];      // chosen as the course is laid, and the same for every boat in it
    const starry = app.stars && app.net.id ? [{ label: 'Bonus stars on the course: sail through one and you have a hazard to send to another boat', items: [['On', true], ['Off', false]].map(([text, v]) => ({ text, on: settings.raceStars === v, act: go(() => changeSettings({ raceStars: v })) })) }] : [];
    const rules = F?.mine && R.how.allow ? [{ label: allowText(R.how.allow), items: [] }] : [];
    if (mate && !app.office.runs) return [{ label: `${R.on ? `${R.view?.text || ''}. Course ${cardName(R.how.card)}, ${R.board}` : 'No race is on'}. You are crew on this boat, and her skipper enters her`, items: [] }, ...(F ? [{ label: `The fleet: ${app.standings().map((r) => `${r.place} ${r.name}, ${r.text}`).join('; ') || 'no boats in it yet'}`, items: [] }] : []), aids];
    if (app.office.me) return [...committeeRow(app, go), ...(R.on ? [{ label: `${R.view.text}. Course ${cardName(R.how.card)}, ${R.board}`, items: [] }] : []), ...(F ? [{ label: `The fleet: ${app.standings().map((r) => `${r.place} ${r.name}, ${r.text}`).join('; ') || 'no boats in it yet'}`, items: [] }] : [])];
    if (R.on && !R.over) return [
      ...starRows(app, go),
      { label: R.view.text, items: led ? [] : R.postponed ? [{ text: 'Take AP down', big: true, act: go(() => app.raceDo('resume')) }] : R.t < 0 ? [{ text: 'On to the next signal', on: false, act: go(() => app.raceDo('skip')) }, { text: 'Postpone', act: go(() => app.raceDo('postpone')) }] : [{ text: 'Abandon', act: go(() => app.raceDo('abandon')) }] },
      ...fleet, ...rules,
      { label: `Course ${cardName(R.how.card)}, ${R.board}. ${R.rounding}${led ? `. ${who} runs this race` : ''}`, items: led ? [...(R.t < 0 && R.may('move') ? [{ text: 'Go to the start line', act: go(() => app.toLine()) }] : []), { text: 'Leave the race', act: go(() => app.raceDo('stop')) }] : [{ text: 'Take it away', act: go(() => app.raceDo('stop')) }, { text: 'Start afresh', act: go(() => app.startRace()) }] },
      { label: R.t < 0 || !R.started ? `${R.bias(app.hud?.v?.twd ?? o.twd)}. Flags up: ${[...R.flags].map((f) => ({ class: 'class', black: 'black', orange: 'orange', first: 'first substitute' })[f] || f).join(', ') || 'none'}` : `Flags up: ${[...R.flags].join(', ') || 'none'}`, items: aids.items.map((i) => ({ ...i, text: `${i.text} the aids` })) },
      ...(R.log.length ? [{ label: `So far: ${R.log.slice(-4).join('. ')}`, items: [] }] : []),
    ];
    const last = R.over ? [{ label: `${R.result}. ${R.code && R.why ? `${R.why}. ` : ''}${R.splits.length ? `Legs ${R.splits.map((t, i) => time(t - (R.splits[i - 1] || 0))).join(', ')}; her polars allow ${R.course.par.map(time).join(', ')}` : ''}`, items: [] }] : [];
    if (guest) return [...last, ...fleet, F && !F.mine ? { label: `${who} has a race on`, items: [{ text: 'Join the race', big: true, act: go(() => app.raceDo('join')) }] } : { label: F ? `${who} runs this race` : `${who} runs the races while you sail together: when one is begun, you are in it`, items: R.on ? [{ text: 'Leave the race', act: go(() => app.raceDo('stop')) }] : [] }, aids];
    // a club's course card, where its buoys are out (buoys.js): its courses for the wind there is, or for every wind
    const club = app.buoys?.club, Cl = club && CLUBS[club], K = clubCourse(settings.raceCard), ours = !!Cl && K?.club === club, deg = (d) => String(Math.round(d) % 360).padStart(3, '0'), rows5 = (label, items) => Array.from({ length: Math.ceil(items.length / 5) }, (_, i) => ({ label: i ? '' : label, items: items.slice(i * 5, i * 5 + 5) }));
    // where a club course's lines go: the card's, at a buoy, or on a spot tapped on the chart (app.dropLine)
    const lineRows = (which, plain) => {
      const key = which === 'start' ? 'raceStartAt' : 'raceFinishAt', v = settings[key], now = !v ? plain : v[0] === '@' ? 'a spot dropped on the chart' : `buoy ${v}`, dropping = app.lineDrop === which;
      return rows5(`${which === 'start' ? 'Start line' : 'Finish line'}: ${now}${dropping ? '. Tap the chart plotter where it goes' : ''}`, [
        { text: which === 'start' ? 'Card' : 'At start', on: !v, act: go(() => changeSettings({ [key]: '' })) },
        { text: dropping ? 'Tapping…' : 'Tap chart', on: dropping || v[0] === '@', act: go(() => { app.lineDrop = dropping ? null : which; if (app.lineDrop && !app.plotter.on) app.plotter.toggle(true); }) },
        ...app.buoys.names.map((n) => ({ text: n, on: v === n, act: go(() => changeSettings({ [key]: n })) })),
      ]);
    };
    const clubRows = !Cl ? [] : [
      { label: ours ? `${Cl.short} course ${K.code}: ${courseText(K)}, ${K.nm != null ? `${K.nm} NM` : 'no length on the card'}. For a wind from ${deg(K.wind[0])}° to ${deg(K.wind[1])}°; the card has the signal boat ${K.rc}${K.legs.includes('A') ? `, and A ${Cl.places[K.a]}` : ''}. Marks to port unless marked s` : `The ${Cl.name}'s buoys are out. Its course card has courses for each wind: this one is from ${deg(wx.from)}°`, items: [{ text: everyWind ? 'For this wind' : 'Every wind', act: go(() => { everyWind = !everyWind; }) }, ...(ours ? [{ text: 'A course to windward', act: go(() => changeSettings({ raceCard: 'W1' })) }] : [])] },
      ...(ours ? lineRows('start', `the card's, off ${Cl.start}`) : []), ...(ours ? lineRows('finish', 'the start line') : []),
      ...groupsFor(club, everyWind ? null : wx.from).flatMap((g) => rows5(`Wind ${deg(g.wind[0])}°–${deg(g.wind[1])}°, the card's signal boat ${g.rc}`, Object.keys(g.courses).map((code) => ({ text: code, on: settings.raceCard === `${club}:${code}`, act: go(() => changeSettings({ raceCard: `${club}:${code}` })) })))),
    ];
    const lays = ours ? `Starts off ${settings.raceStartAt ? (settings.raceStartAt[0] === '@' ? 'the spot you chose' : `buoy ${settings.raceStartAt}`) : `the club: the signal boat anchors on ${Cl.start}`}, the line square to the wind, and boats finish ${settings.raceFinishAt ? 'through a finish line of its own' : 'through it'}` : 'Lays a course to windward of you and begins the start';
    return [
      ...last, ...fleet, ...(app.net.id ? committeeRow(app, go) : []), { label: app.net.id ? `${lays}, for every boat sailing with you` : lays, items: [again, ...(R.on ? [{ text: 'Take it away', act: go(() => app.raceDo('stop')) }] : [])] },
      ...clubRows, ...(ours ? [] : [pick(CARD[settings.raceCard] ? `Course ${settings.raceCard}: ${CARD[settings.raceCard].name.toLowerCase()}` : `Course ${cardName(settings.raceCard)}, on a club's card: choose one laid to windward here`, 'raceCard', card.map(([k]) => [k, k])), pick('Length of the beat', 'raceBeat', Object.entries(BEATS).map(([k, [name, nm]]) => [`${name}, ${nm} NM`, k]))]),
      pick('Starting sequence', 'raceStart', Object.entries(STARTS).map(([k, v]) => [v.name, k])), ...(STARTS[settings.raceStart].flags ? [pick(`Preparatory flag ${PREPS[settings.racePrep]}: ${PREP_MEANS[settings.racePrep]}`, 'racePrep', Object.entries(PREPS).map(([k, v]) => [v, k]))] : []), ...allow, ...starry, aids,
      ...(R.past.length ? [{ label: `Earlier: ${R.past.map((p) => `${p.card} ${time(p.time)}${p.code ? ` ${p.code}` : ''}`).join(', ')}`, items: [] }] : []),
    ];
  }
  if (page === 'life') {
    const bring = (kind) => go(() => { if (settings.life === 'off') changeSettings({ life: 'some' }); app.life.often = settings.life; const no = app.life.call(kind, b); if (no) app.say(no, 7); }), about = [...new Set(app.life.groups.filter((g) => g.kind === 'fish' || g.seen).map((g) => ({ fish: 'fish', dolphins: 'dolphins', orcas: 'orcas', whales: 'a humpback', sperm: 'a sperm whale', mantas: 'manta rays', sharks: 'a whale shark', birds: 'sea birds', jellies: 'jellyfish', turtles: 'sea turtles', octopus: 'an octopus', squid: 'a giant squid' })[g.kind]))], pick = (key, list) => list.map(([text, v]) => ({ text, on: settings[key] === v, act: go(() => { changeSettings({ [key]: v }); app.clearWater(); }) }));
    return [
      { label: about.length ? `About now: ${about.join(', ')}` : 'Nothing about just now', items: pick('life', [['None', 'off'], ['Now and then', 'some'], ['Often', 'lots']]) },
      { label: 'Bring some now', items: [['Fish', 'fish'], ['Sea birds', 'birds'], ['Turtles', 'turtles'], ['Jellyfish', 'jellies']].map(([text, k]) => ({ text, act: bring(k) })) },
      { label: '', items: [['Octopus', 'octopus'], ['Dolphins', 'dolphins'], ['Orcas', 'orcas'], ['Manta rays', 'mantas']].map(([text, k]) => ({ text, act: bring(k) })) },
      { label: '', items: [['Whale shark', 'sharks'], ['Humpback', 'whales'], ['Sperm whale', 'sperm'], ['Giant squid', 'squid']].map(([text, k]) => ({ text, act: bring(k) })) },
      { label: `Water: you can see about ${CLARITY[app.clarity]?.see} m down. Fish and coral are where it is shallow`, items: pick('clarity', [['Auto', 'auto'], ...Object.entries(CLARITY).map(([id, C]) => [C.name, id])]) },
      { label: '', items: [{ text: 'Take me to the shallows', act: go(() => app.toMoorings()) }] },
    ];
  }
  if (page === 'hazards') {
    const H = app.hazards, N = H.now, name = (id) => app.boats.find((q) => q.id === id)?.name || id, bring = (k) => ({ text: HAZARDS[k].name, on: N?.kind === k, act: go(() => { const no = app.race.may('hazards') ? H.start(k, b) : 'There are no hazards in this race.'; if (no) app.say(no, 7); }) }), grim = Object.keys(HAZARDS).filter((k) => !HAZARDS[k].mild).map(bring), away = (to) => go(() => { const x = N.kind === 'wave' ? -N.dir[0] : N.x - b.p[0], z = N.kind === 'wave' ? -N.dir[1] : N.z - b.p[2]; crew.holdCourse(); if (c.helm === 'heading') c.target = (Math.round((Math.atan2(x, -z) * 180) / Math.PI) + to + 360) % 360; });
    return [
      { label: N ? `${HAZARDS[N.kind].name}. ${HAZARDS[N.kind].tip}` : 'For fun: see how she copes. It all acts on the boat, and each boat takes it her own way', items: N ? [{ text: HAZARDS[N.kind].many ? 'Look at them' : 'Look at it', act: go(() => app.hazardView.look()) }, ...(N.sent ? [] : [{ text: HAZARDS[N.kind].many ? 'Send them away' : 'Send it away', act: go(() => H.stop()) }])] : [] },
      ...(N ? [{ label: 'Quickly now', items: [...(N.kind === 'kraken' || N.kind === 'megalodon' ? [] : N.kind === 'skiffs' ? [{ text: 'Weave', on: N.base != null, act: go(() => H.weave(b)) }] : N.kind === 'pirates' ? [{ text: 'Hard on the wind', act: go(() => crew.holdWind(45)) }] : N.kind === 'boards' || N.kind === 'seaweed' ? [{ text: 'Hold her course', on: c.helm === 'heading', act: go(() => crew.holdCourse()) }] : N.kind === 'orcas' ? [{ text: 'To the shallows', act: go(() => { const to = H.shoal(b); if (to == null) return app.say('No shallow water within reach.', 5); crew.holdCourse(); if (c.helm === 'heading') c.target = Math.round(to) % 360; }) }] : [{ text: 'Meet it', act: away(0) }, { text: 'Run', act: away(180) }]), { text: 'Sails down', on: !c.mainUp && crew.want < 0, act: go(() => crew.furlAll()) }, { text: 'Full ahead', on: near(c.throttle[0], 1, 0.01), act: go(() => { c.throttle[0] = c.throttle[1] = 1; }) }] }] : []),
      { label: 'Bring on', items: grim.slice(0, 4) }, { label: '', items: grim.slice(4, 8) }, { label: '', items: grim.slice(8) }, { label: 'Lower risk', items: Object.keys(HAZARDS).filter((k) => HAZARDS[k].mild).map(bring) },
      { label: 'How bad', items: Object.entries(SIZES).map(([k, [text]]) => ({ text, on: H.size === k, act: go(() => { H.size = k; }) })) },
      ...damageRows(b, crew, go), ...weedRows(b, crew, go),
      { label: 'Damage: sails can tear, and the mast can come down', items: [['On', true], ['Off', false]].map(([text, v]) => ({ text, on: settings.damage === v, act: go(() => changeSettings({ damage: v })) })) },
      ...(b.capsized ? [{ label: 'She has capsized', items: [{ text: 'Start again', big: true, act: go(() => app.restart()) }] }] : []),
      ...H.past.slice(0, N ? 1 : 3).map((r) => ({ label: `${HAZARDS[r.kind].name}, ${SIZES[r.size][0].toLowerCase()}: the ${name(r.id)} ${r.verdict}. ${cap(details(r))}`, items: [] })),
    ];
  }
  if (page === 'storm') {
    const D = b.drag, ask = (f) => go(() => { const no = f(); if (no) app.say(no, 7); }), kN = (x) => `${(x / 1000).toFixed(1)} kN`, tws = Math.round(wx.tws / 0.514444), Y = S.trysail, i = crew.storm, jib = crew.want === i && i >= 0, aft = !!c.trysail && c.mainUp > 0;
    const wind = { label: `Wind ${tws} knots, seas ${wx.hs.toFixed(1)} m`, items: [[20, 'Breeze'], [32, 'Near gale'], [40, 'Gale'], [50, 'Storm']].map(([k, text]) => ({ text: `${text}, ${k}`, on: near(wx.tws / 0.514444, k, 0.5), act: go(() => app.setWind(k)) })) };
    if (!Y) return [{ label: 'An open dinghy carries no storm sails and no drogue. In weather like this she belongs ashore', items: [] }, wind];
    const job = crew.job && ['drogue', 'chute', 'recover'].includes(crew.job.kind), out = D.kind === 'chute' ? `Sea anchor, ${Math.round(D.gear.chute.across * 10) / 10} m across, on ${Math.round(D.out)} m of line` : `Drogue of ${D.gear.drogue.cones} cones on ${Math.round(D.out)} m of line`;
    return [
      ...damageRows(b, crew, go),
      { label: `Storm sails: the crew sets the jib over about ${GALE.jib} knots, and the trysail over ${GALE.trysail}`, items: [{ text: 'Crew picks', on: crew.autoSail, act: go(() => crew.makeSail()) }, { text: 'Bare poles', on: !c.mainUp && crew.want < 0, act: go(() => crew.furlAll()) }] },
      { label: '', items: [{ text: `Storm jib ${Math.round(S.headsails[i].area)} m²`, on: jib, act: go(() => crew.stormJib(!jib)) }, { text: `Trysail ${Math.round(Y.area)} m²`, on: aft, act: go(() => { if (aft) { c.mainUp = 0; crew.autoSail = false; } else crew.trysail(); }) }] },
      { label: D.stowed ? 'To slow her down: a drogue from the stern, to run on safely, or a sea anchor from the bow, to stop' : `${out}${D.set || D.hauling ? `, pulling ${kN(D.mean)}` : ''}`, items: D.stowed && !job ? [{ text: 'Stream the drogue', act: ask(() => crew.stream(wx, 'drogue')) }, { text: 'Set the sea anchor', act: ask(() => crew.stream(wx, 'chute')) }]
        : job ? [{ text: 'Crew is at it', on: true, act: () => {} }, { text: 'Break off', act: go(() => crew.stop()) }] : [{ text: 'Get it in', big: true, act: ask(() => crew.recover(wx)) }] },
      wind,
    ];
  }
  if (page === 'anchor') {
    const k = b.tackle, g = k.gear, line = g.rope ? 'line' : 'chain', ask = (f) => go(() => { const no = f(); if (no) app.say(no, 7); }), near = k.held ? null : app.mooring?.nearest(b.p[0], b.p[2]), kN = (x) => (x < 995 ? `${Math.round(x / 10) * 10} N` : `${(x / 1000).toFixed(1)} kN`);
    const where = k.state === 'ball' ? `On a mooring in ${k.depth.toFixed(1)} m, pulling ${kN(k.load)}` : k.anchored ? `${k.dragging ? 'Dragging! ' : ''}${Math.round(k.out)} m of ${line} in ${k.depth.toFixed(1)} m: ${k.scope.toFixed(1)} to 1. Pulling ${kN(k.load)}, set to hold ${kN(k.most)}` : k.state === 'falling' ? `The anchor is ${k.out.toFixed(0)} m below the roller` : `${k.depth > 39.5 && !app.place ? 'More than 40' : k.depth.toFixed(1)} m of water at the bow. She carries ${g.length} m of ${line}, anchor ${g.kg < 10 ? g.kg.toFixed(1) : Math.round(g.kg)} kg`;
    const scope = app.scope || 5, dist = near && (near.far < 1000 ? `${Math.round(near.far / 5) * 5} m` : `${(near.far / 1852).toFixed(1)} miles`), brg = near && Math.round((Math.atan2(near.ball.at[0] - b.p[0], b.p[2] - near.ball.at[1]) * 180) / Math.PI + 360) % 360;
    return [
      { label: where, items: crew.job ? [{ text: 'Crew is at it', on: true, act: () => {} }, { text: 'Break off', act: go(() => crew.stop()) }]
        : k.state === 'ball' ? [{ text: 'Let go of the mooring', big: true, act: go(() => crew.letGo()) }]
        : k.stowed ? [{ text: 'Anchor here', big: true, act: ask(() => crew.anchor(wx, scope)) }] : [{ text: 'Weigh anchor', big: true, act: ask(() => crew.weigh(wx)) }] },
      ...(k.state === 'ball' ? [] : [{ label: `${g.rope ? 'Line' : 'Chain'} for each metre from the bow down to the bottom`, items: [3, 5, 7].map((n) => ({ text: `${n} to 1`, on: scope === n, act: go(() => { app.scope = n; if (k.anchored && !crew.job) { k.free = false; k.want = k.forScope(n); } }) })) }]),
      ...(k.state === 'ball' ? [] : [{ label: 'Windlass, by hand', items: [{ text: 'Let go', on: !k.stowed && k.want > k.out, act: go(() => { crew.job = null; k.drop(k.forScope(scope)); }) }, { text: `Haul 5 m`, act: go(() => k.veer(-5)) }, { text: `Veer 5 m`, act: go(() => k.veer(5)) }, { text: 'Hold', act: go(() => { if (!k.stowed) { k.free = false; k.want = k.out; } }) }, { text: 'Haul up', on: !k.stowed && k.want < k.out, act: go(() => k.haul()) }] },
        { label: 'The bottom', items: Object.entries(GROUND).map(([id, B]) => ({ text: B.name, on: k.bottom === id, act: go(() => { app.bottom = k.bottom = id; app.clearWater(); }) })) }]),
      ...(near ? [{ label: `Mooring balls: the nearest is ${dist} away, bearing ${String(brg).padStart(3, '0')}°. Made up, not real ones`, items: [{ text: 'Pick one up', act: ask(() => crew.pickUp(wx, near.ball, app.depthAt)) }, { text: 'Take me there', act: go(() => app.toMoorings()) }] }] : k.held ? [] : [{ label: 'No mooring balls: nowhere near here is shallow enough', items: [] }]),
      { label: 'Sails and engines', items: [{ text: 'Make sail', on: c.mainUp > 0, act: go(() => crew.makeSail()) }, { text: 'Sails down', on: !c.mainUp && crew.want < 0, act: go(() => crew.furlAll()) }, ...[['Astern', -0.5], ['Stop', 0], ['Half', 0.5]].map(([text, t]) => ({ text, on: Math.abs(c.throttle[0] - t) < 0.01, act: go(() => { crew.job = null; c.throttle[0] = c.throttle[1] = t; }) }))] },
    ];
  }
  if (page === 'trim') {
    const sheet = (k, d) => go(() => crew.sheet(k, d)), list = [
      { label: 'Crew', items: [{ text: 'Crew trims', on: c.autoTrim, act: go(() => { c.autoTrim = true; }) }, { text: 'I trim', on: !c.autoTrim, act: go(() => { c.autoTrim = false; crew.autoSail = false; }) }] },
      { label: `Main ${Math.round(Math.abs(b.boom))}°`, items: [{ text: 'Sheet in', act: sheet('mainSheet', -3) }, { text: 'Ease', act: sheet('mainSheet', 3) }, { text: 'Flatter', act: go(() => crew.flat(-0.08)) }, { text: 'Fuller', act: go(() => crew.flat(0.08)) }] },
      { label: `Headsail ${Math.round(Math.abs(b.jib))}°`, items: [{ text: 'Sheet in', act: sheet('jibSheet', -2) }, { text: 'Ease', act: sheet('jibSheet', 2) }] },
      ...(crew.kite ? [
        { label: `${S.mono ? 'Pole' : 'Tack, out to the windward bow'}: ${Math.round(b.pole)}°. Square to the wind: ${Math.round(bestPole(Math.abs(o.awa), crew.kite.pole.max))}°`, items: [['Forward', -10], ['Forward a little', -2], ['Aft a little', 2], ['Aft', 10]].map(([text, d]) => ({ text, act: go(() => crew.tune('pole', d)) })) },
        { label: `${S.mono ? 'Pole end' : 'Tack'} ${near(c.poleUp, 0.5, 0.04) ? 'level with the clew' : c.poleUp > 0.5 ? 'high: the luff opens' : 'low: the luff closes'}`, items: [['Lower', -0.1], ['Level', null], ['Raise', 0.1]].map(([text, d]) => ({ text, on: d == null && near(c.poleUp, 0.5, 0.04), act: go(() => crew.tune('poleUp', d ?? 0.5 - c.poleUp)) })) },
      ] : []),
      ...(crew.polable ? [{ label: `Whisker pole: ${b.wing ? 'out, wing on wing' : b.whisker.out > 0 ? 'on its way' : 'stowed'}. It holds the headsail out to windward on a run`, items: [['Crew decides', null], ['Out', true], ['Stowed', false]].map(([text, v]) => ({ text, on: c.whisker === v, act: go(() => crew.whisker(v)) })) }] : []),
      { label: c.trysail ? 'Trysail, in place of the mainsail' : 'Mainsail', items: [{ text: c.mainUp ? 'Lower' : 'Hoist', act: go(() => { c.mainUp = c.mainUp ? 0 : 1; }) }, ...REEFS.map((_, i) => ({ text: i ? `Reef ${i}` : 'Full', on: !c.trysail && c.reef === i, act: go(() => { if (c.trysail) crew.trysail(false); crew.reef(i); }) })), ...(S.trysail ? [{ text: 'Trysail', on: !!c.trysail, act: go(() => crew.trysail(!c.trysail)) }] : [])] },
      { label: 'Headsail', items: [{ text: 'Crew picks', on: crew.autoSail, act: go(() => { crew.autoSail = true; }) }, { text: 'None', on: crew.want < 0, act: go(() => crew.set(-1)) }] },
      { items: S.headsails.map((h, i) => ({ text: `${h.name} ${Math.round(h.area)} m²`, on: crew.want === i, act: go(() => crew.set(i)) })) },
    ];
    return list;
  }
  const F = app.current, live = app.live && { label: `Live at ${app.live.time} local time`, items: [{ text: 'Live weather', on: true, act: go(() => app.setLive(true)) }, { text: 'I set it', on: false, act: go(() => app.setLive(false)) }] };
  const current = { label: F.kn < 0.05 ? 'No current' : `Current ${F.kn.toFixed(1)} knots towards ${Math.round(F.to)}°`, items: [['None', 0], ['½ kn', 0.5], ['1 kn', 1], ['2 kn', 2]].map(([text, k]) => ({ text, on: !F.tidal && near(F.kn, k, 0.04), act: go(() => app.setCurrent(k)) })).concat(app.tide.on ? { text: 'Tidal', on: F.tidal, act: go(() => app.setCurrent(null)) } : [], { text: 'Turn 45°', act: go(() => app.setCurrent(F.kn, F.to + 45)) }) };
  const D = app.tide, turn = D.next(), sign = (m) => `${m < 0 ? '−' : '+'}${Math.abs(m).toFixed(1)} m`, tide = [
    ...(app.place ? [] : [{ label: 'Tide, from low to high water', items: [['None', 0], ['1 m', 1], ['3 m', 3], ['6 m', 6]].map(([text, m]) => ({ text, on: near(D.range, m, 0.01), act: go(() => app.setTide(m)) })) }]),
    ...(D.on ? [{ label: `Tide ${sign(D.level)} and ${D.rising ? 'rising' : 'falling'}${turn ? `. ${turn.high ? 'High' : 'Low'} water ${sign(turn.level)} ${D.curve ? `at ${D.clock(turn.t)}, now ${D.clock()}` : `in ${((turn.t - D.t) / 3600).toFixed(1)} h`}` : ''}`,
      items: [{ text: 'Next low', act: go(() => D.jump('low')) }, { text: 'Next high', act: go(() => D.jump('high')) }, { text: D.curve ? 'Now' : 'Real pace', on: D.rate === 1 && (!D.curve || Math.abs(D.t - Date.now() / 1000) < 90), act: go(() => D.real()) }, { text: '60 × faster', on: D.rate > 1, act: go(() => { D.rate = D.rate > 1 ? 1 : 60; }) }] }] : []),
  ];
  if (page === 'place') {
    const P = app.place, out = [{ label: P ? `Sailing at ${P.name}${app.live ? `. Wind now ${Math.round(app.live.wind.kn)} kn from ${Math.round(app.live.wind.from)}°, waves ${wx.hs.toFixed(1)} m` : ''}` : 'Sail somewhere real, with its weather now', items: [{ text: 'Made-up islands', on: !P, act: go(() => P && app.goToIslands()) }, ...(P ? [{ text: 'Chart round the boat', act: go(() => { const [la, lo] = P.toLatLon(b.p[0], b.p[2]); app.goTo(la, lo, P.name, false, app.design); }) }] : [])] }];
    if (P) out.push(live || { label: 'Weather', items: [{ text: 'Live weather', on: false, act: go(() => app.setLive(true)) }, { text: 'I set it', on: true, act: go(() => {}) }] });
    for (let i = 0; i < app.places.length; i += 3) out.push({ items: app.places.slice(i, i + 3).map(([name, la, lo]) => ({ text: name, on: P?.name === name, act: go(() => app.goTo(la, lo, name)) })) });
    const own = app.designs?.() || [], D = app.designer, A = app.design;      // places of the visitor's own (designs.js); the chart they are drawn on is a web page's
    if (D || own.length) out.push({ label: A ? `A place of your own: ${A.name}` : 'Places of your own', items: [...(D ? [{ text: A ? 'Change it' : P ? 'Add to this place' : 'Change these islands', act: go(() => D.start()) }, { text: 'New sea', act: go(() => D.fresh()) }] : []), ...own.slice(0, D ? 1 : 3).map((d) => ({ text: d.name, on: A?.id === d.id, act: go(() => app.sailDesign(d)) }))] });
    for (let i = D ? 1 : 3; i < own.length; i += 3) out.push({ items: own.slice(i, i + 3).map((d) => ({ text: d.name, on: A?.id === d.id, act: go(() => app.sailDesign(d)) })) });
    const M = app.landmarks, seen = M?.names || [], span = seen.filter((q) => q.clear).sort((a, c) => a.clear - c.clear)[0];
    if (M && (seen.length || !settings.landmarks)) out.push({ label: !settings.landmarks ? 'Landmarks: off' : `Landmarks: ${seen.slice(0, 4).map((q) => q.text).join(', ')}${seen.length > 4 ? ` and ${seen.length - 4} more` : ''}${span ? `. Least room under a bridge: ${Math.round(span.clear)} m, the ${span.text}; her mast stands ${M.air(b.spec).toFixed(1)} m` : ''}`, items: [{ text: 'Shown', on: settings.landmarks, act: go(() => changeSettings({ landmarks: true })) }, { text: 'Not shown', on: !settings.landmarks, act: go(() => changeSettings({ landmarks: false })) }] });
    out.push(...around(app, go)); return out;
  }
  if (page === 'weather') return [
    ...(live ? [live] : []),
    { label: 'Wind, knots', items: [5, 8, 12, 16, 20, 25, 32, 40, 50].map((k) => ({ text: `${k}`, on: near(wx.tws / 0.514444, k, 0.5), act: go(() => app.setWind(k)) })) },
    { label: `From ${Math.round((wx.from + 360) % 360)}°`, items: [['N', 0], ['E', 90], ['S', 180], ['W', 270], ['−15°', null, -15], ['+15°', null, 15]].map(([text, a, d]) => ({ text, on: a != null && near(wrap(wx.from - a), 0, 1), act: go(() => app.setWind(null, a ?? (wx.from + d + 360) % 360)) })) },
    { label: 'Gusts', items: [['None', 0], ['Some', 0.5], ['Squally', 1.1]].map(([text, g]) => ({ text, on: near(wx.gust, g, 0.01), act: go(() => { wx.gust = g; }) })) },
    { label: `Waves ${wx.hs.toFixed(1)} m`, items: [['Flat', null], ['Sheltered', 'sheltered'], ['Bay', 'bay'], ['Open sea', 'open']].map(([text, s]) => ({ text, on: s ? !wx.flat && !wx.picked && wx.sea === s : wx.flat, act: go(() => { if (app.live) app.setLive(false); wx.setWaves(null, null); wx.flat = !s; if (s) wx.sea = s; }) })) },
    { label: wx.picked ? `Height: ${wx.chosen.hs == null ? `${wx.hs.toFixed(1)} m, as the wind raises` : wx.hs < wx.chosen.hs * 0.93 ? `${wx.hs.toFixed(1)} m is as high as waves ${wx.period.toFixed(0)} s apart stand before they break` : `${wx.hs.toFixed(1)} m`}` : 'Or choose their height, metres', items: [['As above', null], ...HEIGHTS.map((h) => [`${h}`, h])].map(([text, h]) => ({ text, on: !wx.flat && wx.chosen.hs === h, act: go(() => { if (app.live) app.setLive(false); wx.setWaves(h, wx.chosen.period); }) })) },
    { label: `Crest to crest: ${wx.flat || wx.hs < 0.02 ? 'no waves' : `${wx.period.toFixed(1)} s, ${Math.round(lengthOf(wx.period))} m apart`}`, items: [['As the wind', null], ...PERIODS.map((t) => [`${t} s`, t])].map(([text, t]) => ({ text, on: !wx.flat && wx.chosen.period === t, act: go(() => { if (app.live) app.setLive(false); wx.setWaves(wx.chosen.hs, t); }) })) },
    { label: 'How the seas run', items: [['Regular', 'regular'], ['Crossing swell', 'crossing'], ['Confused', 'confused']].map(([text, m]) => ({ text, on: wx.mix === m && !wx.flat, act: go(() => wx.setMix(m)) })) },
    ...tide, current,
  ];
  if (page === 'shape') {
    const pct = (k) => `${Math.round(c[k] * 100)}%`, tune = (k, d) => go(() => crew.tune(k, d)), F = b.shape || { main: { twist: 0 }, jib: { twist: 0 } }, pull = (label, k, hint) => ({ label: `${label} ${pct(k)}${hint ? `: ${hint}` : ''}`, items: [{ text: 'Ease', act: tune(k, -0.2) }, { text: 'Ease a little', act: tune(k, -0.05) }, { text: 'Pull a little', act: tune(k, 0.05) }, { text: 'Pull on', act: tune(k, 0.2) }] });
    const lead = c.lead > 0.05 ? `${Math.round(c.lead * 100)}% forward` : c.lead < -0.05 ? `${Math.round(-c.lead * 100)}% aft` : 'in the middle';
    return [
      { label: 'Crew', items: [{ text: 'Crew sets it all', on: c.autoTrim, act: go(() => { c.autoTrim = true; }) }, { text: 'I set it', on: !c.autoTrim, act: go(() => { c.autoTrim = false; crew.autoSail = false; }) }] },
      pull('Outhaul', 'outhaul', 'flattens the foot of the main'), pull(S.mono ? 'Backstay' : 'Backstay, rig tension', 'backstay', 'bends the mast and tightens the forestay'), pull('Cunningham', 'cunningham', 'pulls the draft forward'),
      pull('Vang', 'vang', `holds the boom down. Main twist ${Math.round(F.main.twist)}° more than usual`),
      { label: `Traveller: boom ${Math.round(c.car)}° off the centreline with the sheet hard in`, items: [{ text: 'Down 5°', act: tune('car', 5) }, { text: 'Down 1°', act: tune('car', 1) }, { text: 'Up 1°', act: tune('car', -1) }, { text: 'Up 5°', act: tune('car', -5) }, { text: 'Under the boom', act: go(() => crew.tune('car', b.boom ? Math.abs(b.boom) - c.car : 0)) }] },
      { label: `Headsail cars ${lead}. Headsail twist ${F.jib.twist > 0.5 ? `${Math.round(F.jib.twist)}° open` : F.jib.twist < -0.5 ? `${Math.round(-F.jib.twist)}° closed` : 'as usual'}`, items: [{ text: 'Aft', act: tune('lead', -0.25) }, { text: 'Aft a little', act: tune('lead', -0.05) }, { text: 'Forward a little', act: tune('lead', 0.05) }, { text: 'Forward', act: tune('lead', 0.25) }] },
    ];
  }
  if (page === 'sky') {
    const K = app.sky, I = K.is, T = app.tide, h = K.sunHeight, when = h > 6 ? 'day' : h > -0.8 ? (T.time % 86400 + T.zone) % 86400 < 43200 ? 'sunrise' : 'sunset' : h > -12 ? 'twilight' : 'night', up = K.moonHeight > 0;
    const pick = (label, list, is, set) => ({ label, items: list.map(([text, v]) => ({ text, on: is(v), act: go(() => set(v)) })) });
    const own = K.box ? /^(Moon|Clouds|Clock)|local time/ : /^$/;
    return [
      ...around(app, go),
      ...[{ label: `${T.clock()} local time, ${when}. The moon is ${Math.round((K.face ?? 0) * 100)}% lit and ${up ? 'up' : 'down'}`, items: [['Dawn', 'dawn'], ['Day', 'day'], ['Dusk', 'dusk'], ['Night', 'night'], ['Now', 'now']].map(([text, v]) => ({ text, on: v === 'now' && T.curve && T.rate === 1 && Math.abs(T.time - Date.now() / 1000) < 90, act: go(() => app.setTime(v)) })) },
      { label: 'Clock', items: [{ text: '− 1 hour', act: go(() => app.setTime(-1)) }, { text: '+ 1 hour', act: go(() => app.setTime(1)) }, { text: 'Real pace', on: T.rate === 1, act: go(() => { T.rate = 1; }) }, { text: '60 × faster', on: T.rate > 1, act: go(() => { T.rate = 60; }) }] },
      pick('Moon', [['Where it is', null], ['Always full', 'full'], ['None', 'none']], (v) => (K.moonIs ?? null) === v, (v) => app.setMoon(v)),
      pick(`Clouds${app.liveSky ? ', as reported' : ''}`, [['Clear', 'clear'], ['Fair', 'fair'], ['Cloudy', 'cloudy'], ['Overcast', 'overcast']], (v) => near(I.cover, { clear: 0.08, fair: 0.38, cloudy: 0.72, overcast: 1 }[v], 0.12) && !app.liveSky, (v) => app.setSky(app.skies[v])),
      pick(`Rain${I.rain > 0.05 ? ` ${I.rain.toFixed(1)} mm an hour` : I.snow > 0.05 ? ', snowing' : ''}`, [['None', 0], ['Drizzle', 0.8], ['Rain', 4], ['Downpour', 16], ['Snow', -1]], (v) => !app.liveSky && (v < 0 ? I.snow > 0.3 : near(I.rain, v, v * 0.3 + 0.1) && I.snow < 0.3), (v) => app.setSky(v < 0 ? { snow: 1.5, rain: 0, cover: Math.max(0.9, I.cover), dark: 0.4 } : { rain: v, snow: 0, ...(v > 0 ? { cover: Math.max(v > 3 ? 1 : 0.8, I.cover), dark: Math.min(0.9, 0.3 + v / 20) } : {}) })),
      pick(`Seeing ${I.vis > 9500 ? 'far' : I.vis >= 1000 ? `${(I.vis / 1852).toFixed(1)} miles` : `${Math.round(I.vis / 10) * 10} m`}`, [['Clear', 40000], ['Haze', 8000], ['Mist', 2500], ['Fog', 600], ['Thick fog', 150]], (v) => !app.liveSky && near(Math.log(I.vis), Math.log(v), 0.3), (v) => app.setSky({ vis: v })),
      pick('Thunderstorm', [['No', false], ['Yes', true]], (v) => I.storm === v, (v) => app.setSky(v ? { storm: true, cover: 1, dark: 0.85, rain: Math.max(I.rain, 10) } : { storm: false })),
      ].filter((r) => !own.test(r.label)),
    ];
  }
  if (page === 'lights') {
    const L = app.lights, pick = (label, list, is, set) => ({ label, items: list.map(([text, v]) => ({ text, on: is(v), act: go(() => set(v)) })) }), shown = L.navOn;
    return [
      pick(`Navigation lights${L.nav === 'auto' ? `: ${shown === 'anchor' ? 'anchor light at the masthead' : shown ? 'on, as it is dark or hard to see' : 'off in daylight'}` : ''}${shown && shown !== 'anchor' && Math.max(...b.c.throttle.map(Math.abs)) > 0.02 ? '. Motoring: steaming light on' : ''}`, [['Automatic', 'auto'], ['Side and stern', 'deck'], ['Tricolour', 'tricolour'], ['Off', 'off']], (v) => L.nav === v, (v) => { L.nav = v; }),
      pick('Cabin lights', [['Automatic', 'auto'], ['On', 'on'], ['Off', 'off']], (v) => L.cabin === v, (v) => { L.cabin = v; }),
      pick('Deck floodlight', [['Off', false], ['On', true]], (v) => L.flood === v, (v) => { L.flood = v; }),
      pick('Screens at night', [['Normal', false], ['Red', true]], (v) => L.red === v, (v) => { L.red = v; }),
      { label: 'Fog signal: one long and two short blasts under sail, one long under power', items: [{ text: 'Sound it', act: go(() => app.sound.horn(b.hoisted > 0.1 || b.unfurled > 0.1)) }] },
    ];
  }
  if (page === 'report') {
    const F = app.feedback;
    return [
      { label: F.text || 'Design feedback: mark a spot on the boat, then say what is wrong. It is filed as a GitHub issue, or kept for the desktop panel.', items: [{ text: F.armed ? 'Now click or pinch the spot…' : 'Mark a spot', on: F.armed, act: go(() => F.arm()) }, { text: 'Cancel', act: go(() => F.cancel()) }] },
      ...[KINDS.slice(0, 4), KINDS.slice(4)].map((r, i) => ({ label: i ? '' : F.spot ? 'What is wrong there?' : '', items: r.map(([id, text]) => ({ text, act: go(() => F.spot && F.send(id, document.getElementById('fb-note')?.value?.trim() || '')) })) })),
    ];
  }
  if (page === 'look') {
    const L = app.look, s = L.s, put = (k) => go(() => L.set(k)), swatch = (label, list, key) => ({ label, items: list.map(([text, v]) => ({ text, on: s[key] === v, act: put({ [key]: v }) })) });
    const logos = ['None', ...L.logos];
    const names = ['', app.model.spec.short, 'Wanderer', 'Seabird', 'Halcyon'], mine = [...L.designs(), ...L.shared].filter((d) => d.boat === b.id).slice(-7);
    const place = (what, shown) => {
      if (!shown) return [];
      const at = s[what + 'At'], Name = what === 'name' ? 'Name' : 'Logo', nudge = (df, dv, dk) => go(() => L.nudge(what, df, dv, dk));
      return [
        { label: `${Name}: ${L.armed === what ? 'click or pinch the hull where it goes' : at ? 'where you put it' : 'finds a clear spot, off the windows'}`, items: [{ text: '◀ Aft', act: nudge(-0.02, 0, 1) }, { text: 'Forward ▶', act: nudge(0.02, 0, 1) }, { text: 'Up', act: nudge(0, 0.08, 1) }, { text: 'Down', act: nudge(0, -0.08, 1) }] },
        { label: '', items: [{ text: 'Smaller', act: nudge(0, 0, 1 / 1.15) }, { text: 'Larger', act: nudge(0, 0, 1.15) }, { text: 'Point at the hull', on: L.armed === what, act: go(() => L.arm(what)) }, { text: 'Find a clear spot', on: !at, act: go(() => L.auto(what)) }] },
      ];
    };
    return [
      swatch('Topsides', HULLS, 'hull'), swatch('Boot top and cove stripes', STRIPES, 'stripe'), swatch('Antifouling', BOTTOMS, 'bottom'),
      { label: `Name on the hull: ${s.name || 'none'}`, items: names.map((n) => ({ text: n || 'None', on: s.name === n, act: put({ name: n }) })) },
      ...rowsOf(logos, 5).map((r, i) => ({ label: i ? '' : 'Logo', items: r.map((n) => ({ text: n, on: (s.logo || 'None') === n, act: put({ logo: n === 'None' ? null : n }) })) })),
      { label: 'Logo on', items: [['The hull', 'hull'], ['The mainsail', 'main'], ['Both', 'both']].map(([text, v]) => ({ text, on: s.logoOn === v, act: put({ logoOn: v }) })) },
      ...place('name', s.name), ...place('logo', s.logo && s.logoOn !== 'main'),
      { label: `Sail cloth. ${CLOTHS[s.cloth].lift > 0.95 ? `A racing cloth: keeps its shape, ${Math.round((CLOTHS[s.cloth].lift / 0.95 - 1) * 100)}% more lift` : 'Cruising cloth'}`, items: Object.entries(CLOTHS).map(([k, C]) => ({ text: C.name, on: s.cloth === k, act: put({ cloth: k }) })) },
      { label: 'Weight of cloth: light cloth flutters more when it luffs', items: [['Light', 'light'], ['Medium', 'medium'], ['Heavy', 'heavy']].map(([text, v]) => ({ text, on: s.weight === v, act: put({ weight: v }) })) },
      { label: 'Window in the headsail', items: [['None', false], ['Window', true]].map(([text, v]) => ({ text, on: s.window === v, act: put({ window: v }) })) },
      { label: `Sail number: ${s.number || 'none'}`, items: [{ text: 'None', on: !s.number, act: put({ number: '' }) }, ...(s.number ? [{ text: 'Smaller', act: put({ numberK: Math.max(0.4, s.numberK / 1.15) }) }, { text: 'Larger', act: put({ numberK: Math.min(2.5, s.numberK * 1.15) }) }] : []), { text: 'New number', act: put({ number: String(100 + Math.floor(Math.random() * 9900)) }) }, { text: 'Start again', act: put({ ...DEFAULT }) }] },
      ...rowsOf([...mine.map((d) => ({ text: d.name.slice(0, 18), act: go(() => L.use(d)) })), { text: 'Save this look', act: go(() => L.saveDesign().then((d) => { L.said = `Saved as “${d.name}”.`; app.changed(); }, (e) => { L.said = `Not saved: ${e.message}`; app.changed(); })) }], 4)
        .map((r, i) => ({ label: i ? '' : L.said || `Designs for this boat${mine.length ? '' : ': none saved yet'}`, items: r })),
    ];
  }
  if (page === 'crew') return crewRows(app, go);
  if (page === 'boat') {
    const C = b.crew, put = (k) => go(() => { changeSettings(k); app.seatCrew(); }), onOff = (app.model.options || []).filter((k) => !k.choices), kgs = C.n * C.kg, share = Math.round((kgs / b.mass) * 100);
    const W = b.wet, L = W.litres, lit = (x) => `${x < 20 ? Math.round(x) : Math.round(x / 10) * 10} L`;
    const where = { windward: 'on the windward rail', hike: 'hiking out to windward', middle: 'in the middle', leeward: 'to leeward', below: 'below' }[C.at];
    return [
      { label: `Crew: ${C.n} aboard, ${C.kg} kg each, ${where}. ${kgs} kg, ${share}% of her weight`, items: [1, 2, 3, 4, 6, 8].map((n) => ({ text: `${n}`, on: C.n === n, act: put({ crew: n }) })) },
      { label: 'Average weight', items: [60, 70, 80, 90, 100].map((kg) => ({ text: `${kg} kg`, on: C.kg === kg, act: put({ crewKg: kg }) })) },
      { label: 'Crew sits', items: [['Windward rail', 'windward'], ['Hiking', 'hike'], ['Middle', 'middle'], ['Leeward', 'leeward'], ['Below', 'below']].map(([text, at]) => ({ text, on: C.at === at, act: put({ crewAt: at }) })) },
      { label: `Crew's weight fore and aft: ${C.s.toFixed(1)} m from the stern, ${C.along == null ? 'where the crew think best' : 'where you put it'}. ${trimText(b.dive)}`, items: [{ text: 'Crew decides', on: C.along == null, act: put({ crewAlong: null }) }] },
      { label: '', slide: ['Stern', 'Bow'], items: SPOTS.map((x) => ({ text: `${Math.round(x * 100)}%`, on: x === SPOTS.reduce((a, q) => (Math.abs(q - C.s / S.lwl) < Math.abs(a - C.s / S.lwl) ? q : a)), act: put({ crewAlong: x }) })) },
      { label: `Water aboard: ${lit(L.deck)} on deck, ${lit(L.well)} in the cockpit${W.cabin ? `, ${lit(L.below)} below` : ''}`, items: W.cabin ? [{ text: W.pump ? 'Bilge pump on' : 'Bilge pump off', on: W.pump, act: go(() => { W.pump = !W.pump; }) }] : [{ text: 'She drains over the stern', act: () => {} }] },
      ...(W.cabin ? [{ label: `${S.mono ? 'Companionway' : 'Saloon door'} ${W.shut ? 'shut' : 'open'}`, items: [['Crew decides', 'crew'], ['Open', 'open'], ['Shut', 'shut']].map(([text, v]) => ({ text, on: W.hatch === v, act: go(() => { W.hatch = v; }) })) }] : []),
      ...(onOff.length ? [{ label: 'Options', items: onOff.map((k) => ({ text: k.label, on: optionOn(b.id, k), act: go(() => setOption(app.model, k.id, !optionOn(b.id, k))) })) }] : []),
      // a choice (which keel): one that changes how she sails puts her back at the start as that boat
      ...(app.model.options || []).filter((k) => k.choices).map((k) => { const sails = !!SAILING[b.id]?.variants?.[k.id]; return { label: `${k.label}${sails ? '. Changing it starts her again' : ''}`, items: k.choices.map((q) => ({ text: q.label, on: optionOn(b.id, k) === q.id, act: go(() => { if (optionOn(b.id, k) === q.id || (sails && app.stays())) return; setOption(app.model, k.id, q.id); if (sails) app.load(b.id); }) })) }; }),
      { items: [{ text: `Walk through the ${app.model.spec.short} ›`, act: () => goVR(`./index.html?boat=${encodeURIComponent(b.id)}`) }] },
      ...boatRows(app, b, go),
    ];
  }
  const P = app.player, T = P.height, places = app.model.places, out = [
    { label: `Your height ${heightText(T.now)}`, items: [{ text: '− 2 cm', act: go(() => T.step(-0.02)) }, { text: '+ 2 cm', act: go(() => T.step(0.02)) }, ...(P.inXR
      ? [{ text: 'As measured', on: !settings.fitHeadset, act: go(() => T.unfit()) }, { text: `Always ${settings.height.toFixed(2)} m`, on: settings.fitHeadset, act: go(() => T.fit()) }]
      : [{ text: 'In a headset too', on: settings.fitHeadset, act: go(() => changeSettings({ fitHeadset: !settings.fitHeadset })) }])] },
    { label: 'Horizon', items: [{ text: 'Steady', on: P.level, act: go(() => { P.level = true; }) }, { text: 'Heel with boat', on: !P.level, act: go(() => { P.level = false; }) }] },
    { label: 'Telltales: red and green wool on the luffs, orange ribbons on the leeches', items: TALES.map(([k, text]) => ({ text, on: settings.tales.includes(k), act: go(() => changeSettings({ tales: settings.tales.includes(k) ? settings.tales.filter((x) => x !== k) : [...settings.tales, k] })) })) },
    { label: 'Telltale size', items: [['Normal', 'normal'], ['Large', 'large'], ['Huge', 'huge']].map(([text, v]) => ({ text, on: settings.taleSize === v, act: go(() => changeSettings({ taleSize: v })) })) },
    { label: 'Pointer beams, in VR', items: [['Thin', 'thin'], ['Normal', 'normal'], ['Thick', 'thick']].map(([text, v]) => ({ text, on: settings.beamWidth === v, act: go(() => changeSettings({ beamWidth: v })) })) },
    { label: 'Open the menu by turning a hand palm up and looking at it, in VR', items: [{ text: 'Palm up opens it', on: settings.palmMenu, act: go(() => changeSettings({ palmMenu: true })) }, { text: 'Only the Menu pill', on: !settings.palmMenu, act: go(() => changeSettings({ palmMenu: false })) }] },
    { label: 'Extra instrument panel at the helm, in VR', items: [['Show', true], ['Hide', false]].map(([text, on]) => ({ text, on: app.hud.podOn === on, act: go(() => { app.hud.pod = on; }) })) },
    { label: 'When I let go of the helm', items: [{ text: 'Pilot takes over', on: crew.mate, act: go(() => { crew.mate = true; }) }, { text: 'Wheel stays put', on: !crew.mate, act: go(() => { crew.mate = false; }) }] },
    { label: `Race plan on the plotters: the quickest way round the course for a ${app.plan.name}${P.inXR ? ' (left controller Y)' : ' (Shift F)'}`, items: [['Show', true], ['Hide', false]].map(([text, on]) => ({ text, on: app.plan.on === on, act: go(() => app.plan.toggle(on)) })) },
    { label: `Chart plotter${P.inXR ? ': in your hand, and on her own plotters where she has them' : ' over the view, and on her own plotters (F)'}${P.inXR ? ' (left controller Y)' : ''}`, items: [['Show', true], ['Hide', false]].map(([text, on]) => ({ text, on: app.plotter.on === on, act: go(() => app.plotter.toggle(on)) })) },
    { label: 'View', items: [{ text: 'Turn left', act: go(() => P.turn(-30)) }, { text: 'Turn right', act: go(() => P.turn(30)) }, { text: 'Sound', on: app.sound.on, act: go(() => app.sound.toggle()) }, { text: 'Start again', act: go(() => app.restart()) }] },
  ];
  for (let i = 0; i < places.length; i += 4) out.push({ label: i ? '' : 'Go to', items: places.slice(i, i + 4).map((p) => ({ text: p.label, on: P.place === p.id, act: go(() => P.goTo(p.id)) })) });
  return out;
}
