import { Button } from "#astryx-effect/Button.ts";
import { Toolbar } from "#astryx-effect/Toolbar.ts";
import type { DrawField } from "#behavior/effect.ts";

import { ACTIONS } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  Toolbar(h, {
    label: "Actions",
    props: {
      disabled: field.isDisabled,
      items: ACTIONS.map((value) => ({ value })),
    },
    startContent: (toolbar) =>
      ACTIONS.map((value) =>
        Button(h, {
          label: value,
          element: toolbar.button({
            element: h.button.on(
              "click",
              field.did(value === "Copy" ? "field" : `own:${value}`),
            ),
            value,
          }),
        }),
      ),
  });
