import { Card } from "astryx-effect/Card.ts";
import { svg } from "astryx-effect/glyph.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import { Archive, Mail } from "lucide-static";

const key = "astryx-effect.sidenav-example.width";
const ReadWidth = Mount.make("SideNavExample.ReadWidth", {}, () =>
  Effect.try(() => Number(localStorage.getItem(key))).pipe(
    Effect.orElseSucceed(() => 260),
    Effect.map((width) => (width >= 180 && width <= 390 ? width : 260)),
  ),
);
const SaveWidth = Command.make(
  "SideNavExample.SaveWidth",
  { args: { width: Schema.Number } },
  ({ width }) =>
    Effect.try(() => {
      localStorage.setItem(key, String(width));
    }).pipe(Effect.ignore),
);
const Message = UiSchema.TaggedEnum({
  Resized: { width: Schema.Number },
  Committed: { width: Schema.Number },
  Collapsed: { collapsed: Schema.Boolean },
});

export const SideNavResizable = Html.component({
  name: "SideNavResizableExample",
  model: Schema.Struct({ width: Schema.Number, collapsed: Schema.Boolean }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ width: 260, collapsed: false }),
  update: {
    Resized: ($, { width }) => $.evolve({ width }),
    Committed: ($, { width }) =>
      $.run(SaveWidth.make({ width }).pipe(Command.asNoop)),
    Collapsed: ($, { collapsed }) => $.evolve({ collapsed }),
  },
  view: (h, { width, collapsed }) =>
    Card(h, { width: "100%", height: 300, padding: 0 })
      .onMount(
        ReadWidth().pipe(Mount.map((width) => Message.Resized({ width }))),
      )
      .children(
        SideNav(h, {
          collapsible: {
            isCollapsed: collapsed,
            onCollapsedChange: (collapsed) => Message.Collapsed({ collapsed }),
          },
          resizable: {
            width,
            maxWidth: 390,
            onWidthChange: (width) => Message.Resized({ width }),
            onWidthCommit: (width) => Message.Committed({ width }),
          },
          children: [
            SideNavItem(h, {
              label: "Inbox",
              icon: svg(Mail),
              href: "#inbox",
              isNavCollapsed: collapsed,
            }),
            SideNavItem(h, {
              label: "Archive",
              icon: svg(Archive),
              href: "#archive",
              isNavCollapsed: collapsed,
            }),
          ],
        }),
      ),
});
