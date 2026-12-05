import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavHeading } from "astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { SideNavSection } from "astryx-effect/SideNavSection.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  BookOpen as BookOpenSvg,
  Plus as PlusSvg,
  Search as SearchSvg,
  Sparkles as SparklesSvg,
  Star as StarSvg,
} from "lucide-static";

const BookOpen = svg(BookOpenSvg);
const Plus = svg(PlusSvg);
const Search = svg(SearchSvg);
const Sparkles = svg(SparklesSvg);
const Star = svg(StarSvg);

const MENU = [
  { label: "New chat", icon: Plus },
  { label: "Search", icon: Search },
] as const;

const LIBRARY = [
  { label: "Saved prompts", icon: Star },
  { label: "Guides", icon: BookOpen },
] as const;

const Page = Schema.Literals([
  ...MENU.map(({ label }) => label),
  ...LIBRARY.map(({ label }) => label),
]);

const SideNavSectionsMessage = UiSchema.TaggedEnum({
  PressedPage: { page: Page },
});

export const SideNavSections = Html.component({
  name: "SideNavSections",
  model: Schema.Struct({ page: Page }),
  message: SideNavSectionsMessage,
}).make({
  init: () => ({ page: "New chat" as const }),
  update: ($, { page }) => $.evolve({ page: () => page }),
  view: (h, model) => {
    const row = ({ label, icon }: (typeof MENU | typeof LIBRARY)[number]) =>
      SideNavItem(h, {
        label,
        icon,
        href: `#${label}`,
        isSelected: label === model.page,
      }).on("click", SideNavSectionsMessage.PressedPage({ page: label }), {
        preventDefault: true,
      });
    return SideNav(h, {
      header: SideNavHeading(h, {
        heading: "AI Assistant",
        subheading: "Free plan",
        headingHref: "#home",
        icon: NavIcon(h, { icon: Icon(h, { icon: Sparkles, size: "sm" }) }),
      }),
      children: [
        SideNavSection(h, {
          title: "Menu",
          isHeaderHidden: true,
          children: MENU.map(row),
        }),
        SideNavSection(h, {
          title: "Library",
          subtitle: "Shared with your team",
          children: LIBRARY.map(row),
        }),
      ],
    });
  },
});
