import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { OverflowList } from "astryx-effect/OverflowList.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const styles = stylex.create({
  resizable: { resize: "horizontal", overflow: "hidden", minWidth: 140 },
});

const ACTIONS = ["Save", "Edit", "Duplicate", "Share", "Archive"];

const OverflowListMenuMessage = UiSchema.TaggedEnum({
  Ran: { action: Schema.String },
  RequestedOpen: {},
  RequestedClose: {},
});

export const OverflowListMenu = Html.component({
  name: "OverflowListMenu",
  model: Schema.Struct({
    open: Schema.Boolean,
    last: Schema.optional(Schema.String),
  }),
  message: OverflowListMenuMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    Ran: ($, { action }) => $.evolve({ last: () => action }),
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      Card(h, {
        padding: 2,
        width: 300,
        maxWidth: "100%",
        xstyle: styles.resizable,
      }).children(
        OverflowList(
          h,
          {
            minVisibleItems: 1,
            overflowRenderer: (hidden) =>
              MoreMenu(h, {
                label: "More actions",
                size: "sm",
                props: {
                  open: model.open,
                  items: hidden.map((action) => ({
                    value: action,
                    label: action,
                  })),
                },
                onEmit: {
                  RequestedOpen: () => OverflowListMenuMessage.RequestedOpen(),
                  RequestedClose: () =>
                    OverflowListMenuMessage.RequestedClose(),
                  Picked: ({ value }) =>
                    OverflowListMenuMessage.Ran({ action: value }),
                  Highlighted: () => undefined,
                  RequestedQuery: () => undefined,
                  Settled: () => undefined,
                },
              }),
          },
          ACTIONS.map((action) => ({
            value: action,
            content: Button(h, {
              label: action,
              size: "sm",
              variant: action === "Save" ? "primary" : "secondary",
              onPress: OverflowListMenuMessage.Ran({ action }),
            }),
          })),
        ),
      ),
      Text(h, { type: "supporting" }).children(
        model.last === undefined ? "Nothing run yet" : `Ran ${model.last}`,
      ),
    ),
});
