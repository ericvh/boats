// A picture all round in place of the drawn sky and land (src/sail/skyboxes.js), as the physics needs to know of it.
// By itself, so that together.js can ask without the menus, which need the bundle's stand-ins (tools/together.check.js runs without them).

import { settings } from '../../../src/settings.js';
import { SKYBOXES, LEAST } from '../../../src/sail/skyboxes.js';

/** A picture is all round, in place of the drawn sky and land. */
export const pictured = () => !!SKYBOXES[settings.surroundings];
/** The ground at a spot (metres over the water) as it counts: land that a picture hides cannot be run into, as on the web page. */
export const unseen = (h) => (pictured() ? Math.min(h, -LEAST) : h);
