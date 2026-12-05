import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Section = Schema.Literals(["inbox", "projects", "reports"]);

const SECTIONS = [
  { value: "inbox", label: "Inbox" },
  { value: "projects", label: "Projects" },
  { value: "reports", label: "Reports" },
] as const;

const AppShellTopNavMessage = UiSchema.TaggedEnum({
  PressedSection: { section: Section },
});

const styles = stylex.create({ frame: { height: 320 } });

export const AppShellTopNav = Html.component({
  name: "AppShellTopNav",
  model: Schema.Struct({ section: Section }),
  message: AppShellTopNavMessage,
}).make({
  init: () => ({ section: "inbox" as const }),
  update: ($, { section }) => $.evolve({ section: () => section }),
  view: (h, model) =>
    Card(h, { padding: 0, width: 640 }).children(
      AppShell(h, {
        xstyle: styles.frame,
        contentPadding: 6,
        topNav: HStack(h, {
          gap: 4,
          vAlign: "center",
          paddingInline: 4,
          paddingBlock: 2,
        }).children(
          Text(h, { type: "label", weight: "semibold" }).children("Acme"),
          HStack(h, { as: "nav", gap: 1 })
            .attr("aria-label", "Sections")
            .children(
              SECTIONS.map(({ value, label }) => {
                const isSelected = value === model.section;
                return TopNavItem(h, { label, href: `#${value}`, isSelected })
                  .attr("aria-current", isSelected ? "page" : undefined)
                  .on(
                    "click",
                    AppShellTopNavMessage.PressedSection({ section: value }),
                    { preventDefault: true },
                  );
              }),
            ),
        ),
        children: VStack(h, { gap: 2 }).children(
          Text(h, { type: "display-3", as: "h2" }).children(
            SECTIONS.find(({ value }) => value === model.section)?.label ?? "",
          ),
          Text(h, { color: "secondary" }).children(
            "The main region scrolls under the header, which stays in place.",
          ),
        ),
      }),
    ),
});
