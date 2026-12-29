import { AppShell } from "astryx-effect/AppShell.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Link } from "astryx-effect/Link.ts";
import { MobileNavToggle } from "astryx-effect/MobileNavToggle.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({ SetOpen: { open: Schema.Boolean } });
export const AppShellCustomMobileNav = Html.component({
  name: "AppShellCustomMobileNav",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, { open }) =>
    Card(h, { padding: 0, width: 640 }).children(
      AppShell(h, {
        height: "auto",
        variant: "section",
        contentPadding: 4,
        mobileNav: {
          breakpoint: "lg",
          hasToggle: false,
          props: { open },
          onEmit: {
            RequestedOpen: () => Message.SetOpen({ open: true }),
            RequestedClose: () => Message.SetOpen({ open: false }),
          },
          header: "Workspace",
          content: Link(h, { href: "#shared-files" }, "Shared files"),
          renderMain: (trigger, children) =>
            HStack(h, { gap: 2, vAlign: "center" }).children(
              MobileNavToggle(h, { trigger, label: "Open workspace" }),
              children,
            ),
        },
        children: Text(h, { type: "body" }).children("Browse your workspace"),
      }),
    ),
});
