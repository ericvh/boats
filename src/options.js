// Options a boat may be seen with or without (a sprayhood, say). A boat's build() may return
//   options: [{ id: 'sprayhood', label: 'Sprayhood', on: false, group }]
// where `group` holds that part, built apart from the merged boat, and `on` is how it comes from the yard.
// The visitor's choice is kept per boat in the settings (boatOptions), so the walkthrough and the
// simulator show the same boat.

import { settings, changeSettings } from './settings.js';

/** Is option `o` of boat `id` shown? */
export const optionOn = (id, o) => settings.boatOptions[id]?.[o.id] ?? !!o.on;

/** Show or hide each option's part as the settings say. Hides every mesh too, so that rays (sitting, lying) skip them. */
export function applyOptions(boat) {
  for (const o of boat.options || []) { const on = optionOn(boat.id, o); o.group?.traverse((m) => { m.visible = on; }); }
}

/** Turn an option on or off, remember it, and show it. */
export function setOption(boat, id, on) {
  changeSettings({ boatOptions: { ...settings.boatOptions, [boat.id]: { ...settings.boatOptions[boat.id], [id]: !!on } } });
  applyOptions(boat);
}
