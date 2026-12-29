import { Link } from "astryx-effect/Link.ts";
import { MobileNav } from "astryx-effect/MobileNav.ts";
import { MobileNavToggle } from "astryx-effect/MobileNavToggle.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({ SetOpen: { open: Schema.Boolean } });
export const MobileNavWorkspace = Html.component({
  name: "MobileNavWorkspace",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, { open }) =>
    MobileNav(h, {
      side: "start",
      header: "Workspaces",
      props: { open },
      onEmit: {
        RequestedOpen: () => Message.SetOpen({ open: true }),
        RequestedClose: () => Message.SetOpen({ open: false }),
        Settled: () => undefined,
        Snapped: () => undefined,
      },
      renderTrigger: (trigger) =>
        MobileNavToggle(h, { trigger, label: "Choose a workspace" }),
      children: Link(h, { href: "#engineering" }, "Engineering"),
    }),
});
