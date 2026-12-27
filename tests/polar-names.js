// The boats there are polars for, one to a line (tests/polar-tables.sh).
import { ALL } from './polar-grid.js';
for (const name of Object.keys(ALL)) (globalThis.print || console.log)(name);
