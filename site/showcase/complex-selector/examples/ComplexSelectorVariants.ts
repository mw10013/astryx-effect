import { ComplexSelector } from "astryx-effect/ComplexSelector.ts";
import { HStack } from "astryx-effect/HStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Variant = Schema.Literals(["input", "secondary", "ghost"]);
const SIZES = { input: "lg", secondary: "md", ghost: "sm" } as const;

const ComplexSelectorVariantsMessage = UiSchema.TaggedEnum({
  RequestedOpen: { variant: Variant },
  RequestedClose: { variant: Variant },
});

export const ComplexSelectorVariants = Html.component({
  name: "ComplexSelectorVariants",
  model: Schema.Struct({ open: Schema.NullOr(Variant) }),
  message: ComplexSelectorVariantsMessage,
}).make({
  init: () => ({ open: null }),
  update: {
    RequestedOpen: ($, { variant }) => $.evolve({ open: variant }),
    RequestedClose: ($, { variant }) =>
      $.evolve({ open: (open) => (open === variant ? null : open) }),
  },
  view: (h, model) =>
    HStack(h, { gap: 4, vAlign: "end", wrap: "wrap" }).children(
      Variant.literals.map((variant) =>
        ComplexSelector(h, {
          key: variant,
          label: `Dates, ${variant}`,
          variant,
          size: SIZES[variant],
          startIcon: "calendar",
          triggerLabel: "Last 7 days",
          content: "Draw a calendar or a form here.",
          props: { open: model.open === variant },
          onEmit: {
            RequestedOpen: () =>
              ComplexSelectorVariantsMessage.RequestedOpen({ variant }),
            RequestedClose: () =>
              ComplexSelectorVariantsMessage.RequestedClose({ variant }),
            Settled: () => undefined,
          },
        }),
      ),
    ),
});
