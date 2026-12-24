// The holiday season: the walkthrough offers Christmas lights with snow, and New Year fireworks, from twelve days before
// Christmas to twelve days after it (13 December to 6 January, by the visitor's own clock). Outside those days neither is
// offered or shown, whatever was chosen. ?holiday in the address offers them on any day, to look at or to show someone;
// ?holiday=christmas and ?holiday=fireworks also start with that one on, without touching the visitor's settings.

import { settings, changeSettings } from './settings.js';

export const HOLIDAYS = [{ id: 'christmas', label: 'Christmas lights' }, { id: 'fireworks', label: 'Fireworks' }];

/** Within twelve days of Christmas? */
export function inSeason(date = new Date()) { const m = date.getMonth(), d = date.getDate(); return (m === 11 && d >= 13) || (m === 0 && d <= 6); }
/** New Year's Eve or New Year's Day? */
export function isNewYear(date = new Date()) { const m = date.getMonth(), d = date.getDate(); return (m === 11 && d === 31) || (m === 0 && d === 1); }

/** Days on which the lights are on for everyone who has not turned them off, by the visitor's own clock: from the first until before the last. */
const LIT = [new Date(2026, 11, 24), new Date(2026, 11, 27)];
export const litByDefault = (date = new Date()) => date >= LIT[0] && date < LIT[1];

/** What to show, given the choices made. Until the visitor says otherwise, the fireworks go with the lights at New Year. */
export function shown(chosen, date = new Date(), asked = null) {
  if (asked == null && !inSeason(date)) return { christmas: false, fireworks: false };
  const christmas = chosen.christmas === true || asked === 'christmas' || (chosen.christmas !== 'off' && litByDefault(date));
  return { christmas, fireworks: asked === 'fireworks' || (chosen.fireworks ?? (christmas && isNewYear(date))) };
}

let asked = globalThis.location ? new URLSearchParams(location.search).get('holiday') : null;
export const holidaysOffered = () => asked != null || inSeason();
export const holidaysOn = () => shown(settings, new Date(), asked);
/** Turn one on or off, and remember it. */
export function setHoliday(id, on) {
  // what the address asked for becomes a choice like any other, so that turning one off leaves the other as it was
  const was = asked === 'christmas' || asked === 'fireworks' ? { [asked]: true } : {};
  if (asked) asked = '';
  changeSettings({ ...was, [id]: id === 'christmas' && !on ? 'off' : on });
}
