import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Icon } from "#astryx-effect/Icon.ts";
import { Stepper } from "#astryx-effect/Stepper.ts";
import { Text } from "#astryx-effect/Text.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

const StepperCaseMessage = UiSchema.TaggedEnum({ Pressed: {} });

const StepperCase = Html.component({
  name: "StepperCase",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: StepperCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { steps, isPressable, ...props } = (h.props.node as NodeOf<"Stepper">)
      .props;
    return Stepper(
      h,
      {
        ...props,
        onStepPress:
          isPressable === true ? () => StepperCaseMessage.Pressed() : undefined,
      },
      steps.map(({ content, indicator, ...step }) => ({
        ...step,
        indicator:
          typeof indicator === "object"
            ? Icon(h, { icon: indicator, size: "sm" })
            : indicator,
        children: content !== undefined && Text(h).children(content),
      })),
    );
  },
});

export const renderers: Renderers = {
  Stepper: (h, node) =>
    StepperCase(h, {
      key: node.props.density,
      props: { node },
    }),
};
