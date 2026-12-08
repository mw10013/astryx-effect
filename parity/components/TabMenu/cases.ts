import { Archive as ArchiveSvg, Settings as SettingsSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { TabListSize } from "#astryx-effect/TabList.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { STATES, vstack } from "#parity/shared/cases.ts";

const Archive = svg(ArchiveSvg);
const Settings = svg(SettingsSvg);

/**
 * A strip of `tabs` with a `TabMenu` of `options` after them, `value`
 * selected. Astryx draws the menu inside its `TabList`; the port draws it
 * after the `TabList`, in a row with the strip's gap.
 */
interface TabMenuProps {
  readonly value: string;
  readonly size?: TabListSize | undefined;
  readonly hasDivider?: boolean | undefined;
  readonly label: string;
  readonly tabs: readonly { readonly value: string; readonly label: string }[];
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
    readonly icon?: Glyph | undefined;
  }[];
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TabMenu: {
      readonly props: TabMenuProps;
      readonly children: readonly [];
    };
  }
}

const OPTIONS = [
  { value: "settings", label: "Settings" },
  { value: "archive", label: "Archive" },
] as const;

const tabMenuNode = (props: Partial<TabMenuProps> = {}): Node => ({
  component: "TabMenu",
  props: {
    value: "overview",
    label: "More",
    tabs: [
      { value: "overview", label: "Overview" },
      { value: "activity", label: "Activity" },
    ],
    options: OPTIONS,
    ...props,
  },
  children: [],
});

/** Room below for the menu, off the page's edges. */
const tabMenu = (props: Partial<TabMenuProps> = {}): Node =>
  vstack({ padding: 2, hAlign: "start", minHeight: 200 }, tabMenuNode(props));

const open = (target: string): CaseState => ({
  pseudo: "focus-visible",
  target,
  opensPopover: true,
  key: "Enter",
});

const ARROW_KEY_HINT =
  "Astryx shows its arrow-key hint popover on first keyboard focus in the strip; the kit's Tabs has no hint, and the port takes the kit's behavior as it is";

const WHOLE_PIXEL_POPUP = {
  reason:
    "The kit sets a popup's `left` and `top` on whole device pixels; Astryx leaves it at the fraction of a pixel it computes, so the popup's 1px border and text sit up to half a pixel apart",
} as const;

export const cases: readonly Case[] = [
  { id: "tab-menu", width: 400, node: tabMenu() },
  {
    id: "tab-menu-selected",
    width: 400,
    node: tabMenu({ value: "archive" }),
  },
  ...(["sm", "lg"] as const).map((size) => ({
    id: `tab-menu-${size}`,
    width: 400,
    node: tabMenu({ size, value: "settings" }),
  })),
  {
    // The selected option, so the trigger draws its indicator.
    id: "tab-menu-divider",
    width: 400,
    node: tabMenu({ hasDivider: true, value: "archive" }),
    expectedDiff: {
      reason:
        "Astryx drops the trigger's indicator onto a `hasDivider` strip's rail, an offset the strip sets for its own children; the port's trigger sits after the strip, so its indicator sits on its own bottom edge",
    },
  },
  {
    id: "tab-menu-open",
    width: 400,
    node: tabMenu(),
    state: open("More"),
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "tab-menu-open-selected",
    width: 400,
    node: tabMenu({ value: "archive" }),
    state: open("Archive"),
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "tab-menu-open-icons",
    width: 400,
    node: tabMenu({
      options: [
        { value: "settings", label: "Settings", icon: Settings },
        { value: "archive", label: "Archive", icon: Archive },
      ],
    }),
    state: open("More"),
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  ...STATES.filter((pseudo) => pseudo !== "focus-visible").map((pseudo) => ({
    id: `tab-menu-${pseudo}`,
    width: 400,
    node: tabMenu(),
    state: { pseudo, target: "More" },
  })),
  {
    id: "tab-menu-focus-visible",
    width: 400,
    node: tabMenu(),
    state: { pseudo: "focus-visible", target: "More" },
    expectedDiff: { reason: ARROW_KEY_HINT },
  },
  {
    // The strip low in the viewport: the menu fits below but ends within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips it
    // above.
    id: "tab-menu-open-flip",
    width: 400,
    node: vstack(
      { padding: 2, hAlign: "start" },
      vstack({ height: 622 }),
      tabMenuNode(),
    ),
    state: open("More"),
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
];
