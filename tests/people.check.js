// The people aboard (sail/crew-list.js): what is read back from settings is made safe, and the usual people fill the rest.
import { cleanSpots, cleanPeople, cleanKit, everyone, surprise, USUAL, MOST, HAIR, SKINS } from '../src/sail/crew-list.js';

const say = typeof print === 'function' ? print : console.log; let bad = 0, n = 0;
const ok = (what, good) => { n++; if (!good) { bad++; say(`FAIL ${what}`); } };
for (const junk of [null, 5, 'x', {}, [null], [{ look: 7 }], [{ look: { sex: 'x' }, wear: [] }]]) ok(`junk ${JSON.stringify(junk)}`, Array.isArray(cleanPeople(junk)) && cleanPeople(junk).every((p) => /^[fm]$/.test(p.look.sex) && p.wear.top === 'tee'));
const p = cleanPeople(JSON.parse('[{"look":{"sex":"m","height":190,"hair":"<b>","top":"#112233","__proto__":{"bad":1},"face":{"jaw":5,"x y":1}},"wear":{"hat":"constructor","vestColor":"red","vest":false}}]'))[0];
ok('keeps what is good', p.look.sex === 'm' && p.look.height === 190 && p.look.top === '#112233' && p.look.face.jaw === 5 && p.wear.vest === false);
ok('drops what is not', !('hair' in p.look) && !('bad' in p.look) && !('x y' in p.look.face) && p.wear.hat === 'none' && p.wear.vestColor === cleanKit().vestColor);
ok('no more than there is room for', cleanPeople(Array(50).fill({})).length === MOST);
ok('the usual people are sound', JSON.stringify(cleanPeople(USUAL)) === JSON.stringify(USUAL) && USUAL.length === MOST);
ok('chosen first', everyone([p])[0] === p && everyone([p])[1] === USUAL[1] && everyone(undefined)[0] === USUAL[0]);
ok('spots are made safe', JSON.stringify(cleanSpots({ mono48: { 0: 'cockpit', 1: 'foredeck', 2: 'moon', 9: 'cockpit' }, 'a b': { 1: 'cockpit' }, x: 4 })) === '{"mono48":{"1":"foredeck"}}' && JSON.stringify(cleanSpots(null)) === '{}');
const kit = (sex, top) => cleanPeople([{ look: { sex }, wear: { top, legs: 'swim', shoes: 'bare' } }])[0].wear;
ok('swimwear is kept', kit('f', 'bikini').top === 'bikini' && kit('f', 'swimsuit').top === 'swimsuit' && kit('m', 'bare').top === 'bare' && kit('f', 'bikini').legs === 'swim' && kit('f', 'bikini').shoes === 'bare');
ok('and changes with the person', kit('m', 'bikini').top === 'bare' && kit('m', 'swimsuit').top === 'bare' && kit('f', 'bare').top === 'bikini' && kit('m', 'tee').top === 'tee');
for (let i = 0; i < 200; i++) { const s = surprise(), L = s.look; ok('a surprise is sound', JSON.stringify(cleanPeople([s])[0]) === JSON.stringify(s) && Object.hasOwn(HAIR[L.sex], L.hair) && SKINS.some((k) => k[1] === L.tone) && L.age >= 18 && L.height > 145 && L.height < 200); }
say(bad ? `${bad} of ${n} failed` : `all ${n} checks passed`); if (bad) throw new Error('failed');
