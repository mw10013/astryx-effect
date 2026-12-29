import { Settings as SettingsSvg, User as UserSvg } from "lucide-static";

import type {
  CommandPaletteItem,
  CommandPaletteLookProps,
} from "#astryx-effect/CommandPalette.ts";
import { svg } from "#astryx-effect/glyph.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG } from "#parity/shared/cases.ts";

export interface CommandPaletteProps extends Omit<
  CommandPaletteLookProps<never>,
  "footer"
> {
  readonly footer?: string | undefined;
  readonly items: readonly CommandPaletteItem[];
  readonly isModal?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly CommandPalette: {
      readonly props: CommandPaletteProps;
      readonly children: readonly [];
    };
  }
}

const PLAIN = [
  { value: "home", label: "Home" },
  { value: "settings", label: "Settings" },
  { value: "profile", label: "Profile" },
];
const GROUPED: readonly CommandPaletteItem[] = [
  { value: "help", label: "Help" },
  {
    value: "settings",
    label: "Open settings",
    group: "Navigation",
    icon: svg(SettingsSvg),
    shortcut: "mod+,",
  },
  { value: "new", label: "New file", group: "Actions", shortcut: "mod+n" },
  {
    value: "profile",
    label: "View profile",
    group: "Navigation",
    icon: svg(UserSvg),
  },
];
const MANY = Array.from({ length: 14 }, (_, index) => ({
  value: `file-${String(index)}`,
  label: `File ${String(index)}`,
}));

const palette = (props: Partial<CommandPaletteProps> = {}): Node => ({
  component: "CommandPalette",
  props: { items: PLAIN, width: 480, ...props },
  children: [],
});
const press = (key: string) =>
  ({ pseudo: "focus-visible", target: "Search commands", key }) as const;

export const cases: readonly Case[] = [
  {
    id: "command-palette-default",
    width: 640,
    node: palette({ width: undefined }),
  },
  { id: "command-palette-phone", width: 358, node: palette({ width: 358 }) },
  {
    id: "command-palette-groups",
    width: 480,
    node: palette({ items: GROUPED }),
  },
  {
    id: "command-palette-long-label",
    width: 300,
    node: palette({
      width: 300,
      items: [{ value: "long", label: LONG, shortcut: "mod+l" }],
    }),
  },
  {
    id: "command-palette-max-height",
    width: 480,
    node: palette({ items: MANY, maxHeight: 300 }),
  },
  {
    id: "command-palette-placeholder-and-footer",
    width: 480,
    node: palette({
      placeholder: "Search files…",
      footer: "Press the shortcut again from any page",
    }),
  },
  {
    id: "command-palette-highlighted",
    width: 480,
    node: palette(),
    state: press("ArrowDown"),
  },
  {
    id: "command-palette-empty",
    width: 480,
    node: palette({ emptySearchText: "No files found" }),
    state: press("z"),
  },
  {
    id: "command-palette-empty-bootstrap",
    width: 480,
    node: palette({ items: [], emptyBootstrapText: "Type a file's name" }),
  },
  {
    id: "command-palette-value",
    width: 480,
    node: palette({ value: "settings" }),
  },
  {
    id: "command-palette-value-highlighted",
    width: 480,
    node: palette({ value: "home" }),
    state: press("Home"),
  },
  {
    id: "command-palette-item-hover",
    width: 480,
    node: palette(),
    state: { pointer: { x: 120, y: 100 } },
  },
  {
    id: "command-palette-modal",
    width: 640,
    node: palette({ width: undefined, isModal: true }),
  },
];
