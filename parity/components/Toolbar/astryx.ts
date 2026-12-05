import { Button } from "@astryxdesign/core/Button";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

const buttons = (labels: readonly string[] | undefined) =>
  labels?.map((label) =>
    createElement(loose(Button), { key: label, label, variant: "secondary" }),
  );

export const renderers: Renderers = {
  Toolbar: ({ props: { start, center, end, ...look } }) =>
    createElement(loose(Toolbar), {
      ...look,
      startContent: buttons(start),
      centerContent: buttons(center),
      endContent: buttons(end),
    }),
};
