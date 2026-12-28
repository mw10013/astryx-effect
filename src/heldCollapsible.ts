import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as UiSchema from "effect/ui/UiSchema";

const Toggled = UiSchema.TaggedEnum({ Toggled: { open: Schema.Boolean } });

/**
 * The kit's `Collapsible`, open as `open` says when the app passes it, and
 * otherwise holding that itself.
 */
export const HeldCollapsible = Html.component({
  name: "AstryxHeldCollapsible",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
  }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Toggled,
  events: Toggled,
  restore: false,
}).make({
  init: ({ props }) => ({ open: props.open ?? props.defaultOpen }),
  update: {
    Toggled: ($, { open }) =>
      ($.props.open === undefined ? $.evolve({ open }) : $).emit(
        Toggled.Toggled({ open }),
      ),
  },
  parts: (p, model) =>
    p.child(KitCollapsible.Collapsible, {
      props: { open: p.props.open ?? model.open, keepMounted: true },
      onEmit: {
        Toggled: ({ open }) => Toggled.Toggled({ open }),
        Settled: () => undefined,
      },
      parts: (collapsible) => collapsible,
    }),
});
