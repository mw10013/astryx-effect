import { SelectableCardGroup } from "#astryx-effect/SelectableCardGroup.ts";
import type { Renderers } from "#parity/effect.ts";

import { plans } from "./cases.ts";

export const renderers: Renderers = {
  SelectableCardGroup: (h, { props: { type, isDisabled, ...look } }) =>
    SelectableCardGroup(
      h,
      {
        ...look,
        label: "Plan",
        description: "Choose a workspace plan.",
        ...(type === "multiple"
          ? {
              type,
              props: { value: ["team"], disabled: isDisabled },
              onEmit: { Updated: () => undefined },
            }
          : {
              type,
              props: { value: "team", disabled: isDisabled },
              onEmit: { Picked: () => undefined },
            }),
      },
      plans.map((item) => ({ ...item, children: item.label })),
    ),
};
