import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { BottomSheet } from "#astryx-effect/BottomSheet.ts";
import { Button } from "#astryx-effect/Button.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import type { BottomSheetProps } from "./cases.ts";

const sheet = <M>(
  h: Html.H<M>,
  props: BottomSheetProps,
  isOpen = true,
  closed?: M,
) =>
  BottomSheet(
    h,
    {
      ...props.sheet,
      label: "Details",
      props: {
        open: isOpen,
        ...(props.hasScrim === false && {
          modal: false,
          disablePointerDismissal: true,
        }),
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => closed,
        Settled: () => undefined,
        Snapped: () => undefined,
      },
    },
    () => h.div.children(props.body.map((line) => h.div.children(line))),
  );

export const renderers: Renderers = {
  BottomSheet: (h, node) => sheet(h, node.props),
};

const LiveMessage = UiSchema.TaggedEnum({
  OpenChanged: { isOpen: Schema.Boolean },
});

/**
 * A button that opens the sheet, with its open state in its Model, as the
 * gallery draws it.
 */
const LiveSheet = Html.component({
  name: "LiveSheet",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ isOpen: Schema.Boolean }),
  message: LiveMessage,
}).make({
  init: () => ({ isOpen: false }),
  update: ($, { isOpen }) => $.evolve({ isOpen }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"BottomSheet">;
    return h.div.children(
      Button(h, {
        label: "Open sheet",
        onPress: LiveMessage.OpenChanged({ isOpen: true }),
      }),
      sheet(
        h,
        node.props,
        model.isOpen,
        LiveMessage.OpenChanged({ isOpen: false }),
      ),
    );
  },
});

export const liveRenderers: Renderers = {
  BottomSheet: (h, node) => LiveSheet(h, { props: { node } }),
};
