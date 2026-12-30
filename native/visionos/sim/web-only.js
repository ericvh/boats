// What src/sail/controls.js takes from modules that draw with three.js or work on a web page. The menus in the app (menu.js)
// are made by controls.js itself, and it needs these names to be there; tools/bundle.py puts this file in those modules' place
// (STAND_INS). They are for pages the app does not offer, but for the groups of boats, which are the web page's own.

import { SAILING } from '../../../src/sail/specs.js';
import { GROUPS, groupOf } from '../../../src/sail/groups.js';

// look.js, rig.js, sea.js, feedback.js: the Look, Sea life and Report pages
export const HULLS = [], STRIPES = [], BOTTOMS = [], DEFAULT = {}, CLOTHS = {}, CLARITY = {}, KINDS = [];
// xrui.js
export const goVR = () => {};
// harbor.js: boats by their groups, in order, without the empty ones
export const grouped = (boats) => GROUPS.map(([id, name]) => ({ id, name, boats: boats.filter((b) => groupOf(SAILING[b.id]) === id) })).filter((g) => g.boats.length);
// sky.js: the air's colour, for the shaders of the hazards' views, which the app does not run (sim/props.js)
export const AIR = '';
