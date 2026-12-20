// Options a boat may be seen with or without (a sprayhood, say). A boat's build() may return
//   options: [{ id: 'sprayhood', label: 'Sprayhood', on: false, group }]
// where `group` holds that part, built apart from the merged boat, and `on` is how it comes from the yard.
// An option may instead be a choice between versions of a part (the keels a boat was sold with):
//   options: [{ id: 'keel', label: 'Keel', on: 'swing', choices: [{ id: 'swing', label: 'Swing keel', group, note }, ...] }]
// where `on` is the choice she comes with and `note` a few words for the line under her name.
// The visitor's choice is kept per boat in the settings (boatOptions), so the walkthrough and the
// simulator show the same boat; the simulator sails her by it too (sail/specs.js, `variants`).
// Sailing together each boat tells the others what she has chosen (optionsChosen), and is drawn with it.
// A choice that changes none of her parts, only how she floats and sails (her load), is not the model's to offer: every boat
// whose sailing specification has it (sail/specs.js, `variants`) is given it here (SHARED).

import { settings, changeSettings } from './settings.js';
import { SAILING } from './sail/specs.js';

const SHARED = [{ id: 'load', label: 'Load', on: 'light', choices: [{ id: 'light', label: 'Light ship' }, { id: 'loaded', label: 'Loaded', note: 'loaded' }] }];
/** Give a boat the shared options her sailing specification has and her model does not offer itself. Done once, when her options are first applied. */
function share(boat) { for (const o of SHARED) if (SAILING[boat.id]?.variants?.[o.id] && !(boat.options || []).some((k) => k.id === o.id)) boat.options = [...(boat.options || []), o]; }

/**
 * Is option `o` of boat `id` shown? For a choice, the id of the version chosen. chosen: what to go by in place of
 * this browser's settings ({ keel: 'fin' }): another sailor's boat as they have her. What it leaves out is as she comes from the yard.
 */
export const optionOn = (id, o, chosen = settings.boatOptions[id]) => {
  const v = chosen?.[o.id];
  if (o.choices) return o.choices.some((c) => c.id === v) ? v : o.on;
  return typeof v === 'boolean' ? v : !!o.on;
};

/** Every option of a boat as it is set, to tell someone else: { keel: 'fin', sprayhood: true }. */
export const optionsChosen = (boat) => Object.fromEntries((boat.options || []).map((o) => [o.id, optionOn(boat.id, o)]));

/** Every option as buttons to offer: { label, on, id, value }, where pressing one means setOption(boat, id, value). */
export function optionButtons(boat) {
  return (boat.options || []).flatMap((o) => {
    const on = optionOn(boat.id, o);
    return o.choices ? o.choices.map((c) => ({ label: c.label, on: on === c.id, id: o.id, value: c.id, choice: true })) : [{ label: o.label, on, id: o.id, value: !on }];
  });
}

/** What the choices made say about her, for the line under her name: ['fin keel, draft 1.22 m']. */
export const optionNotes = (boat) => (boat.options || []).filter((o) => o.choices).map((o) => o.choices.find((c) => c.id === optionOn(boat.id, o))?.note).filter(Boolean);

/** Show or hide each option's part as the settings say, or as `chosen` does (optionOn). Hides every mesh too, so that rays (sitting, lying) skip them. */
export function applyOptions(boat, chosen) {
  const show = (group, on) => group?.traverse((m) => { m.visible = on; });
  share(boat);
  for (const o of boat.options || []) {
    const on = optionOn(boat.id, o, chosen);
    if (o.choices) for (const c of o.choices) show(c.group, c.id === on); else show(o.group, on);
  }
}

/** Turn an option on or off (or, for a choice, to the version `on` names), remember it, and show it. */
export function setOption(boat, id, on) {
  const o = (boat.options || []).find((k) => k.id === id), v = o?.choices ? String(on) : !!on;
  changeSettings({ boatOptions: { ...settings.boatOptions, [boat.id]: { ...settings.boatOptions[boat.id], [id]: v } } });
  applyOptions(boat);
}
