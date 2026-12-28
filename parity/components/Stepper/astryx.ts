import { Icon } from "@astryxdesign/core/Icon";
import { Step, Stepper } from "@astryxdesign/core/Stepper";
import { Text } from "@astryxdesign/core/Text";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  Stepper: ({ props: { steps, isPressable, ...props } }) =>
    createElement(
      loose(Stepper),
      { ...props, onStepClick: isPressable === true ? noop : undefined },
      ...steps.map(({ content, indicator, ...step }, index) =>
        createElement(
          loose(Step),
          {
            ...step,
            key: index,
            step: index,
            indicator:
              typeof indicator === "object"
                ? createElement(Icon, {
                    icon: glyphComponent(indicator),
                    size: "sm",
                  })
                : indicator,
          },
          content === undefined
            ? undefined
            : createElement(Text, null, content),
        ),
      ),
    ),
};
