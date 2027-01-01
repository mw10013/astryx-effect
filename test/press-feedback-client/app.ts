import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { ClickableCard } from "#astryx-effect/ClickableCard.ts";
import { Collapsible } from "#astryx-effect/Collapsible.ts";
import { Item } from "#astryx-effect/Item.ts";
import { Link } from "#astryx-effect/Link.ts";
import { TrackLongPress } from "#astryx-effect/LongPress.ts";
import { SelectableCard } from "#astryx-effect/SelectableCard.ts";
import { SideNavItem } from "#astryx-effect/SideNavItem.ts";
import { makeTabList } from "#astryx-effect/TabList.ts";
import { Token } from "#astryx-effect/Token.ts";
import { VStack } from "#astryx-effect/VStack.ts";
import { mount } from "#test/mount.ts";

const Message = UiSchema.TaggedEnum({
  Pressed: { name: Schema.String },
  Opened: { open: Schema.Boolean },
});
const Tab = Schema.Literals(["first", "second"]);
const Tabs = makeTabList({ value: Tab });

const Page = Html.component({
  name: "PressFeedbackPage",
  model: Schema.Struct({ pressed: Schema.String, open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ pressed: "", open: false }),
  update: {
    Pressed: ($, { name }) => $.evolve({ pressed: name }),
    Opened: ($, { open }) => $.evolve({ open }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      Link(h, { href: "#link" }, "Terms"),
      Token(h, {
        label: "Design",
        onPress: Message.Pressed({ name: "token" }),
        onRemove: Message.Pressed({ name: "remove" }),
      }),
      Item(h, {
        label: "Ada",
        onPress: Message.Pressed({ name: "row" }),
        endContent: Button(h, {
          label: "Call",
          onPress: Message.Pressed({ name: "call" }),
        }),
      }),
      ClickableCard(
        h,
        { label: "Plan", onPress: Message.Pressed({ name: "card" }) },
        "Plan",
      ),
      SelectableCard(h, { label: "Free", props: { checked: false } }, "Free"),
      Tabs(h, { "aria-label": "Views", props: { value: "first" } }, [
        { value: "first", label: "First" },
        { value: "second", label: "Second" },
      ]),
      Collapsible(h, {
        trigger: "Details",
        props: { open: model.open },
        onEmit: { Toggled: Message.Opened, Settled: () => undefined },
      }),
      Link(h, { href: "#mounted" }, "Mounted").onMount(
        TrackLongPress().pipe(
          Mount.map(() => Message.Pressed({ name: "held" })),
        ),
      ),
      SideNavItem(h, {
        label: "Inbox",
        href: "#inbox",
        actions: h.button.attr("type", "button").children("Mute"),
      }),
      h.output.children(model.pressed),
    ),
});
mount(Page);
