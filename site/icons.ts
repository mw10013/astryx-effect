/**
 * The neutral theme's glyphs, which every component draws by name. `App.ts`
 * imports this, and both entries import `App.ts`, so the server and the
 * client draw the same glyphs.
 */
import { registerIcons } from "astryx-effect/icons.ts";
import { neutralIcons } from "astryx-effect/neutralIcons.ts";

registerIcons(neutralIcons);
