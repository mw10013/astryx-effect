import { Archive as ArchiveSvg, Settings as SettingsSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { TabListSize } from "#astryx-effect/TabList.ts";
import type { Case, CaseState, ExpectedDiff, Node } from "#parity/cases.ts";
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

/** Room below for the menu, off the page's edges. */
const tabMenu = (props: Partial<TabMenuProps> = {}): Node =>
  vstack(
    { padding: 2, hAlign: "start", minHeight: 200 },
    {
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
    },
  );

const open = (target: string): CaseState => ({
  pseudo: "focus-visible",
  target,
  opensPopover: true,
  key: "Enter",
});

const ARROW_KEY_HINT =
  "Astryx shows its arrow-key hint popover on first keyboard focus in the strip; the kit's Tabs has no hint, and the port takes the kit's behavior as it is";

// Astryx's menu sits inside the strip's scroll container and the port's beside
// it, so Chromium rasters the row a fraction of a pixel apart. Text and
// stroked glyphs stay under the noise floor; the marker's edges cross it.
const MARKER_RASTER: ExpectedDiff = {
  reason:
    "Astryx draws the menu inside the strip's scroll container and the port beside it, so the marker's edges raster a fraction of a pixel apart",
  maxPixels: 2,
};

export const cases: readonly Case[] = [
  { id: "tab-menu", width: 400, node: tabMenu(), markerDiff: MARKER_RASTER },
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
    id: "tab-menu-open",
    width: 400,
    node: tabMenu(),
    state: open("More"),
    expectedDiff: {
      reason:
        "Linux's Chromium anti-aliases one pixel of the popup's rounded corner two levels of 255 apart; macOS's draws both the same",
      maxPixels: 1,
      platforms: ["linux"],
    },
  },
  {
    id: "tab-menu-open-selected",
    width: 400,
    node: tabMenu({ value: "archive" }),
    state: open("Archive"),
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
  },
  ...STATES.filter((pseudo) => pseudo !== "focus-visible").map((pseudo) => ({
    id: `tab-menu-${pseudo}`,
    width: 400,
    node: tabMenu(),
    state: { pseudo, target: "More" },
    markerDiff: MARKER_RASTER,
  })),
  {
    id: "tab-menu-focus-visible",
    width: 400,
    node: tabMenu(),
    state: { pseudo: "focus-visible", target: "More" },
    expectedDiff: { reason: ARROW_KEY_HINT, maxPixels: 4940 },
    markerDiff: { reason: ARROW_KEY_HINT, maxPixels: 4761 },
  },
];
