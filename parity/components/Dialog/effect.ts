import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { Dialog, DialogHeader } from "#astryx-effect/Dialog.ts";
import { HStack } from "#astryx-effect/HStack.ts";
import { Layout, LayoutContent, LayoutFooter } from "#astryx-effect/Layout.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import type { DialogProps } from "./cases.ts";

/** A header slot's ghost button, from its label. */
const ghost = <M>(h: Html.H<M>, label: string | undefined) =>
  label === undefined
    ? undefined
    : Button(h, { label, variant: "ghost", size: "sm" });

// An inline dialog leaves focus where it is, as Astryx's inline dialog does.
const dialog = <M>(
  h: Html.H<M>,
  props: DialogProps,
  isOpen = true,
  closed?: M,
) =>
  Dialog(
    h,
    {
      ...props.dialog,
      props:
        props.isModal === true
          ? { open: isOpen }
          : { open: isOpen, topLayer: false, initialFocus: false },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => closed,
        Settled: () => undefined,
      },
    },
    (parts) => {
      const header =
        props.header === undefined
          ? undefined
          : DialogHeader(h, parts, {
              ...props.header,
              startContent: ghost(h, props.header.startContent),
              endContent: ghost(h, props.header.endContent),
            });
      if (props.isWithoutLayout === true)
        return h.div.children(header, props.body);
      return Layout(h, {
        header,
        content: LayoutContent(h).children(props.body),
        footer:
          props.footer === undefined
            ? undefined
            : LayoutFooter(
                h,
                { hasDivider: props.footer.hasDivider },
                HStack(h, { gap: 2, hAlign: "end" }).children(
                  props.footer.buttons.map((button) => Button(h, button)),
                ),
              ),
      });
    },
  );

export const renderers: Renderers = {
  Dialog: (h, node) => dialog(h, node.props),
};

const LiveMessage = UiSchema.TaggedEnum({
  OpenChanged: { isOpen: Schema.Boolean },
});

/**
 * A button that opens the dialog, with its open state in its Model, as the
 * gallery draws it.
 */
const LiveDialog = Html.component({
  name: "LiveDialog",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ isOpen: Schema.Boolean }),
  message: LiveMessage,
}).make({
  init: () => ({ isOpen: false }),
  update: ($, { isOpen }) => $.evolve({ isOpen }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"Dialog">;
    return h.div.children(
      Button(h, {
        label: "Open dialog",
        onPress: LiveMessage.OpenChanged({ isOpen: true }),
      }),
      dialog(
        h,
        node.props,
        model.isOpen,
        LiveMessage.OpenChanged({ isOpen: false }),
      ),
    );
  },
});

export const liveRenderers: Renderers = {
  Dialog: (h, node) => LiveDialog(h, { props: { node } }),
};
