import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { CenteredHero } from "./CenteredHero.ts";
import code from "./CenteredHero.ts?raw";

export const template: Template = {
  slug: "centered-hero",
  name: "Gallery - Centered hero",
  description:
    "A centered headline, short blurb and paired call-to-action buttons over one wide, rounded picture.",
  code,
  render: (h) => ToastViewport(h, { view: () => CenteredHero(h, {}) }),
};
