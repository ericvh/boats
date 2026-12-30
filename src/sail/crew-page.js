// The Crew page: who is seen aboard, and how each of them looks. Rows like those of controls.js, for the panel and a headset's menu alike.
import { settings, changeSettings } from '../settings.js';
import { topsFor, LEGS, SHOES, HATS, HAIR, HAIR_COLORS, SKINS, COLORS, SPOTS, USUAL, everyone, surprise, cleanPeople } from './crew-list.js';

const at = { who: 0, part: 'body' };      // whose looks the page shows, and which of them
const rowsOf = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n)), steps = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d);
const feet = (cm) => { const n = Math.round(cm / 2.54); return `${Math.floor(n / 12)}′ ${n % 12}″`; };
const FEATURES = Object.fromEntries(['european', 'asian', 'african'].map((k) => [k, 0]));

/** Change somebody: keeps everyone before them as they are now. */
function put(i, look, wear) {
  const all = everyone(settings.people), n = Math.max(settings.people.length, i + 1), p = all[i]; all[i] = { look: { ...p.look, ...look }, wear: { ...p.wear, ...wear } }; changeSettings({ people: all.slice(0, n) });
}
/** A code from the Avatar workshop (AV1~...), or null if it is not one. */
function readCode(text) {
  try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(/AV1~([\w-]+)/.exec(text)[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); return o.look && typeof o.look === 'object' ? o.look : null; } catch { return null; }
}

/** go: wraps an action so that the menus are drawn again after it. */
export function crewRows(app, go) {
  const solo = !!app.mates?.aboard, show = solo ? 'helm' : settings.showCrew, n = show === 'none' ? 0 : show === 'helm' ? 1 : Math.min(app.people?.most ?? 8, Math.max(1, app.boat.crew.n)), P = app.people, out = [
    { label: 'People to see aboard. Showing or placing them does not change how she sails', items: [['None', 'none'], ['Helm only', 'helm'], ['Everyone', 'all']].map(([text, v]) => ({ text, on: show === v, act: go(() => changeSettings({ showCrew: v })) })) },
  ]; if (!n) return out; if (solo) out[0] = { label: 'How the others aboard see you', items: [] };
  const i = (at.who = Math.min(at.who, n - 1)), { look: L, wear: W } = everyone(settings.people)[i], sex = L.sex === 'm' ? 'm' : 'f', set = (look, wear) => go(() => put(i, look, wear));
  const choose = (label, map, key, per = 4) => rowsOf(Object.entries(map), per).map((r, j) => ({ label: j ? '' : label, items: r.map(([k, text]) => ({ text, on: W[key] === k, act: set(null, { [key]: k }) })) }));
  const colors = (label, list, now, act) => ({ label: `${label}: ${(list.find((c) => c[1] === now)?.[0] || 'another').toLowerCase()}`, dots: true, items: list.map(([text, c]) => ({ text, dot: c, on: c === now, act: act(c) })) });
  const slide = (label, ends, values, now, key) => ({ label, slide: ends, items: values.map((v) => ({ text: `${v}`, on: v === values.reduce((a, q) => (Math.abs(q - now) < Math.abs(a - now) ? q : a)), act: set({ [key]: v }) })) });
  // where on deck: the whole crew at once, or one of them. The helm stays at the helm
  const id = app.boat.id, spots = settings.crewSpots[id] || {}, seen = new Set(), here = Object.entries(SPOTS).filter(([k, t]) => app.model.places.some((p) => p.id === k) && !seen.has(t) && seen.add(t)), crew = Array.from({ length: n - 1 }, (_, k) => k + 1);
  const send = (who, k) => go(() => { const now = { ...spots }; for (const w of who) if (k) now[w] = k; else delete now[w]; changeSettings({ crewSpots: { ...settings.crewSpots, [id]: now } }); });
  const where = (label, who, all) => rowsOf([['', 'Crew decides'], ...here], 3).map((r, j) => ({ label: j ? '' : label, items: r.map(([k, text]) => ({ text, on: crew.length > 0 && who.every((w) => (spots[w] || '') === k), act: send(all, k) })) }));
  if (show === 'all') out.push({ label: `How many aboard: ${app.boat.crew.n}. Each adds their weight, as on the Boat page`, items: [1, 2, 3, 4, 6, 8].map((c) => ({ text: `${c}`, on: app.boat.crew.n === c, act: go(() => { changeSettings({ crew: c }); app.seatCrew(); }) })) });
  if (crew.length) out.push(...where('Where the crew are, all but the helm', crew, [1, 2, 3, 4, 5, 6, 7]));
  if (show === 'all') out.push({ label: 'Who', items: Array.from({ length: n }, (_, k) => ({ text: k ? `${k + 1}` : 'Helm', on: k === i, act: go(() => { at.who = k; }) })) });
  out.push({ label: P?.failed > 2 ? 'Their bodies did not load. Check the connection, then choose again who to see' : P?.waiting ? 'Getting dressed…' : '', items: [
    { text: 'Woman', on: sex === 'f', act: set({ sex: 'f', hair: 'ponytail01', beard: 0, height: Math.min(L.height, 172) }) }, { text: 'Man', on: sex === 'm', act: set({ sex: 'm', hair: 'short02', height: Math.max(L.height, 176) }) },
    { text: 'Surprise me', act: go(() => { const all = everyone(settings.people); all[i] = surprise(); changeSettings({ people: all.slice(0, Math.max(settings.people.length, i + 1)) }); }) },
    ...(app.player.inXR ? [] : [{ text: 'Look closely', on: P?.watching != null, act: go(() => { if (P) P.watching = P.watching != null ? null : i; }) }]) ] });
  if (P?.watching != null) P.watching = i;
  if (!i && at.part === 'where') at.part = 'body';
  out.push({ label: '', items: [['Body', 'body'], ['Hair', 'hair'], ['Clothes', 'clothes'], ['Gear', 'gear'], ...(i ? [['Where', 'where']] : [])].map(([text, v]) => ({ text, on: at.part === v, act: go(() => { at.part = v; }) })) });
  if (at.part === 'where' && i) out.push(...where(`Where ${i + 1} is, alone`, [i], [i]));
  if (at.part === 'body') out.push(
    slide(`Height ${L.height} cm · ${feet(L.height)}`, ['Short', 'Tall'], steps(150, 202, 2), L.height, 'height'), slide('Build', ['Slim', 'Heavy'], steps(0, 100, 5), L.build ?? 50, 'build'), slide('Muscle', ['Soft', 'Strong'], steps(0, 100, 5), L.muscle ?? 50, 'muscle'), slide(`Age ${L.age ?? 30}`, ['Young', 'Old'], steps(18, 84, 3), L.age ?? 30, 'age'),
    { label: 'Skin', items: SKINS.map(([text, tone, from]) => ({ text, on: L.tone === tone, act: set({ tone, ...FEATURES, [from]: 100 }) })) },
  );
  if (at.part === 'hair') out.push(
    ...rowsOf(Object.entries(HAIR[sex]), 5).map((r, j) => ({ label: j ? '' : 'Style', items: r.map(([k, text]) => ({ text, on: L.hair === k, act: set({ hair: k }) })) })), colors('Color', HAIR_COLORS, L.hairColor, (c) => set({ hairColor: c, beardColor: null })),
    slide('Length', ['Shorter', 'Longer'], steps(55, 160, 7), L.length ?? 100, 'length'), slide('Fullness', ['Flat', 'Full'], steps(80, 130, 5), L.volume ?? 100, 'volume'), ...(sex === 'm' ? [slide('Beard', ['Shaved', 'Full'], steps(0, 100, 10), L.beard ?? 0, 'beard')] : []),
  );
  if (at.part === 'clothes') out.push(...rowsOf(Object.entries(topsFor(sex)), 4).map((r, j) => ({ label: j ? '' : 'Top', items: r.map(([k, text]) => ({ text, on: W.top === k, act: set(null, { top: k, ...(/^(swimsuit|bikini)$/.test(k) ? { legs: 'swim', shoes: 'bare' } : k === 'bare' && W.legs === 'jeans' ? { legs: 'trunks' } : {}) }) })) })), ...(W.top === 'bare' ? [] : [colors(W.top === 'swimsuit' ? 'Swimsuit’s color' : 'Top’s color', COLORS, L.top, (c) => set({ top: c }))]), ...choose('Legs', { ...LEGS, swim: W.top === 'swimsuit' ? 'Just the swimsuit' : sex === 'f' ? 'Bikini bottoms' : LEGS.swim }, 'legs'), ...(W.top === 'swimsuit' && W.legs === 'swim' ? [] : [colors(`${W.legs === 'swim' && sex === 'f' ? 'Bikini bottoms' : LEGS[W.legs]}: color`, COLORS, L.bottom, (c) => set({ bottom: c }))]), ...choose('Shoes', SHOES, 'shoes'));
  if (at.part === 'gear') out.push({ label: 'Life jacket', items: [['Worn', true], ['Off', false]].map(([text, v]) => ({ text, on: W.vest === v, act: set(null, { vest: v }) })) }, ...(W.vest ? [colors('Life jacket’s color', COLORS, W.vestColor, (c) => set(null, { vestColor: c }))] : []), ...choose('Hat', HATS, 'hat'), ...(W.hat !== 'none' ? [colors('Hat’s color', COLORS, W.hatColor, (c) => set(null, { hatColor: c }))] : []), { label: 'Sunglasses', items: [['Worn', true], ['Off', false]].map(([text, v]) => ({ text, on: W.glasses === v, act: set(null, { glasses: v }) })) });
  out.push({ label: '', items: [
    ...(app.player.inXR ? [] : [{ text: 'Use an Avatar workshop code', act: go(() => { const t = prompt('Paste the code from the Avatar workshop (it starts with AV1~):', ''); if (t == null) return; const look = readCode(t); if (!look) return app.say('That is not an Avatar workshop code. They start with AV1~', 6); const all = everyone(settings.people); all[i] = { ...cleanPeople([{ look, wear: all[i].wear }])[0] }; changeSettings({ people: all.slice(0, Math.max(settings.people.length, i + 1)) }); }) }]),
    { text: 'As they were at first', act: go(() => { const all = everyone(settings.people); all[i] = USUAL[i]; changeSettings({ people: settings.people.length > i ? all.slice(0, settings.people.length) : settings.people }); }) } ] });
  return out;
}
