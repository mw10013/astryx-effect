import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Item } from "@astryxdesign/core/Item";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  Item: ({ props: { startContent, button, isPressable, ...props } }) =>
    createElement(loose(Item), {
      ...props,
      startContent:
        startContent === undefined
          ? undefined
          : createElement(Icon, {
              icon: glyphComponent(startContent),
              size: "sm",
            }),
      endContent:
        button === undefined
          ? props.endContent
          : createElement(Button, { label: button, size: "sm" }),
      onClick: isPressable === true ? noop : undefined,
    }),
};
