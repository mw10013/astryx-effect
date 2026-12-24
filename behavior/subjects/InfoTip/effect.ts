import { InfoTip } from "#astryx-effect/InfoTip.ts";
import type { DrawField } from "#behavior/effect.ts";

import { HELP } from "./subject.ts";

export const draw: DrawField = (h) =>
  InfoTip(h, { content: HELP, label: "About the SKU" });
