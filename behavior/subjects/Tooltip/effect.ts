import { Button } from "#astryx-effect/Button.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import { IconButton } from "#astryx-effect/IconButton.ts";
import { Tooltip } from "#astryx-effect/Tooltip.ts";
import type { DrawField } from "#behavior/effect.ts";

import { HELP } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  Tooltip(h, {
    key: "bold",
    content: HELP,
    view: (tooltip) =>
      field.variant === "repeats"
        ? IconButton(h, {
            label: HELP,
            icon: Icon(h, { icon: "check" }),
            tooltip: tooltip.trigger,
            props: { disabled: field.isDisabled },
            onPress: field.did("field"),
          })
        : Button(h, {
            label: "Bold",
            tooltip: tooltip.trigger,
            props: { disabled: field.isDisabled },
            onPress: field.did("field"),
          }),
  });
