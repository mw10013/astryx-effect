/**
 * The parity cases: each draws one component with real Astryx (`astryx.ts`)
 * and with the port (`effect.ts`), and `scripts/parity.ts` diffs the two
 * screenshots. Both pages read this one table, so their cases cannot drift.
 *
 * The value lists come from Astryx's own style modules where it exports them,
 * so a value Astryx adds gets a case.
 */
import { spacingStepToToken } from "@astryxdesign/core/Layout/padding.stylex";
import type {
  SpacingStep,
  StackCrossAlignment,
  StackMainAlignment,
} from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorStyles,
  sizeByTypeStyles,
  sizeStyles,
  weightStyles,
} from "@astryxdesign/core/Text/text.stylex";
import type * as KitButton from "effect/ui/kit/Button";
import { ChevronDown, Compass, Ellipsis, Folder, type IconNode } from "lucide";

import type {
  AppShellVariant,
  AppShellProps as PortAppShellProps,
} from "#astryx-effect/AppShell.ts";
import type {
  BannerContainer,
  BannerElevation,
  BannerStatus,
  BannerProps as PortBannerProps,
} from "#astryx-effect/Banner.ts";
import type {
  ButtonElevation,
  ButtonLookProps,
  ButtonSize,
  ButtonVariant,
} from "#astryx-effect/Button.ts";
import type {
  CardElevation,
  CardVariant,
  CardProps as PortCardProps,
} from "#astryx-effect/Card.ts";
import type { CollapsibleChevronPosition } from "#astryx-effect/Collapsible.ts";
import type { ContextMenuSize } from "#astryx-effect/ContextMenu.ts";
import type {
  DialogHeaderProps as PortDialogHeaderProps,
  DialogProps as PortDialogProps,
} from "#astryx-effect/Dialog.ts";
import type { HStackProps as PortHStackProps } from "#astryx-effect/HStack.ts";
import type {
  IconColor,
  IconSize,
  IconProps as PortIconProps,
} from "#astryx-effect/Icon.ts";
import type { IconButtonLookProps } from "#astryx-effect/IconButton.ts";
import type { PopoverLookProps } from "#astryx-effect/Popover.ts";
import type {
  SegmentedControlItemProps as PortSegmentedControlItemProps,
  SegmentedControlProps as PortSegmentedControlProps,
  SegmentedControlSize,
} from "#astryx-effect/SegmentedControl.ts";
import type {
  SelectorOptions as PortSelectorOptions,
  SelectorSize,
} from "#astryx-effect/Selector.ts";
import type {
  StackProps as PortStackProps,
  StackElement,
} from "#astryx-effect/Stack.ts";
import type {
  TabListLookProps,
  TabListSize,
  TabLookProps,
} from "#astryx-effect/TabList.ts";
import type {
  TextProps as PortTextProps,
  TextElement,
} from "#astryx-effect/Text.ts";
import type {
  TextAreaProps as PortTextAreaProps,
  TextAreaSize,
} from "#astryx-effect/TextArea.ts";
import type {
  TextInputProps as PortTextInputProps,
  TextInputSize,
  TextInputStatusType,
  TextInputStatusVariant,
} from "#astryx-effect/TextInput.ts";
import type {
  ToggleButtonGroupProps as PortToggleButtonGroupProps,
  ToggleButtonProps as PortToggleButtonProps,
} from "#astryx-effect/ToggleButtonGroup.ts";
import type {
  SectionVariant,
  ToolbarDivider,
  ToolbarGap,
  ToolbarSize,
} from "#astryx-effect/Toolbar.ts";
import type { TopNavItemProps as PortTopNavItemProps } from "#astryx-effect/TopNavItem.ts";
import type { VStackProps as PortVStackProps } from "#astryx-effect/VStack.ts";
import { W } from "#parity/shared/cases.ts";

// Props without `xstyle`, which each host compiles on its own; any tag.
type StackProps = Omit<PortStackProps<StackElement>, "xstyle">;
type HStackProps = Omit<PortHStackProps<StackElement>, "xstyle">;
type VStackProps = Omit<PortVStackProps<StackElement>, "xstyle">;
type TextProps = Omit<PortTextProps<TextElement>, "xstyle">;
type CardProps = Omit<PortCardProps, "xstyle">;
// Without `onEmit` and `key`, which each host wires on its own; a text icon.
export type SegmentedControlProps = Omit<
  PortSegmentedControlProps<never>,
  "xstyle" | "onEmit" | "key"
>;
export type SegmentedControlItemProps = Omit<
  PortSegmentedControlItemProps<never>,
  "icon"
> & { readonly icon?: string | undefined };

export type ButtonProps = Omit<
  ButtonLookProps<never>,
  "xstyle" | "icon" | "endContent"
> & {
  readonly icon?: string | undefined;
  readonly endContent?: string | undefined;
  readonly props?: KitButton.ButtonProps | undefined;
};
type IconButtonProps = Omit<IconButtonLookProps<never>, "xstyle" | "icon"> & {
  readonly icon: string;
  readonly props?: KitButton.ButtonProps | undefined;
};

type IconProps = Omit<PortIconProps, "xstyle">;
type BannerProps = Omit<
  PortBannerProps<never>,
  "xstyle" | "title" | "description" | "icon" | "endContent" | "children"
> & {
  readonly title: string;
  readonly description?: string | undefined;
  readonly endContent?: readonly ButtonProps[] | undefined;
};
// A Lucide icon, which each host draws as its Icon at `sm`.
type TopNavItemProps = Omit<PortTopNavItemProps<never>, "xstyle" | "icon"> & {
  readonly icon?: IconNode | undefined;
};

// Without `onUpdate`, which each host wires on its own, the caller's
// element and the StyleX styles.
export type TextInputProps = Omit<
  PortTextInputProps<never>,
  "onUpdate" | "element" | "containerXstyle" | "controlXstyle"
>;
export type TextAreaProps = Omit<
  PortTextAreaProps<never>,
  "onUpdate" | "element" | "containerXstyle" | "controlXstyle"
>;
export type SelectorProps = Omit<
  PortSelectorOptions<never>,
  "key" | "onEmit" | "containerXstyle" | "controlXstyle"
>;

/**
 * A dialog drawn in place, `isInline`, as Astryx draws one for its docs, or
 * `isModal`, open in the top layer over a backdrop, which the script
 * screenshots across the viewport. Its content is Astryx's `Layout`: a
 * `DialogHeader`, the body in a `LayoutContent`, and the buttons in a
 * `LayoutFooter`.
 */
export interface DialogProps {
  readonly dialog: Pick<
    PortDialogProps<never>,
    "width" | "maxHeight" | "padding" | "variant" | "position"
  >;
  readonly isModal?: boolean | undefined;
  /** Its `onOpenChange` draws the close button. */
  readonly header?:
    | (Omit<
        PortDialogHeaderProps<never>,
        "title" | "subtitle" | "onOpenChange" | "startContent" | "endContent"
      > & {
        readonly title: string;
        readonly subtitle?: string | undefined;
        readonly hasClose?: boolean | undefined;
      })
    | undefined;
  readonly body: string;
  readonly footer?:
    | {
        readonly buttons: readonly ButtonProps[];
        readonly hasDivider?: boolean | undefined;
      }
    | undefined;
}

/**
 * A tooltip around a button, which the case opens with keyboard focus on the
 * button. `side` and `align` are the kit's, where Astryx takes `placement`
 * `above` or `below` and `alignment`.
 */
export interface TooltipProps {
  readonly content: string;
  readonly side?: "top" | "bottom" | undefined;
  readonly align?: "start" | "center" | undefined;
  readonly button: ButtonProps;
}

/** A toggle button group with its toggles, text only. */
export type ToggleButtonGroupProps = Omit<
  PortToggleButtonGroupProps<never>,
  "key" | "onEmit" | "xstyle"
> & {
  readonly items: readonly Omit<
    PortToggleButtonProps<never>,
    "icon" | "isIconOnly"
  >[];
};

/**
 * A popover around a button, which the case opens with Enter on the focused
 * button. Its content is text.
 */
export type PopoverProps = Omit<
  PopoverLookProps<never>,
  "content" | "xstyle"
> & {
  readonly content: string;
  readonly button: ButtonProps;
};

/**
 * The shell's slots as nodes, which each host draws its own way. Each host
 * gives the shell `shellFrame` (`shell.ts`), a fixed height, so a case fits
 * its box where Astryx's shell fills the viewport.
 */
export type AppShellProps = Omit<
  PortAppShellProps<never>,
  "children" | "topNav" | "banner" | "xstyle"
> & {
  readonly topNav?: Node | undefined;
  readonly banner?: Node | undefined;
};

/** The selected tab's `value`, which the kit's `props.value` holds. */
export type TabListProps = Omit<TabListLookProps, "xstyle"> & {
  readonly value: string;
};

// A Lucide icon, which each host draws as its Icon at `sm`.
export type TabProps = Omit<
  TabLookProps<never>,
  "xstyle" | "icon" | "selectedIcon" | "endContent"
> & {
  readonly value: string;
  readonly icon?: IconNode | undefined;
};

export interface TabNode {
  readonly component: "Tab";
  readonly props: TabProps;
  readonly children: readonly [];
}

/**
 * One menu row: the kit item's `value`, `label`, `disabled` and `checked`,
 * and the look's `variant` and `endContent`.
 */
export interface MenuRow {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean | undefined;
  readonly checked?: boolean | undefined;
  readonly variant?: "default" | "destructive" | undefined;
  readonly endContent?: string | undefined;
}

export type MenuOption =
  | MenuRow
  | { readonly type: "divider" }
  | {
      readonly type: "radio-group";
      readonly label: string;
      readonly items: readonly MenuRow[];
    };

/**
 * A menu that hangs off a button, which the case opens with Enter. The kit's
 * `align` is `start`, Astryx's default `alignment`.
 */
export interface DropdownMenuProps {
  readonly trigger: string;
  readonly items: readonly MenuOption[];
  readonly menuWidth?: number | undefined;
}

/**
 * A context menu over an area holding one button, which the case opens with
 * a right click on the button.
 */
export interface ContextMenuProps {
  readonly area: string;
  readonly items: readonly MenuOption[];
  readonly size?: ContextMenuSize | undefined;
  readonly menuWidth?: number | undefined;
}

/** A toolbar of secondary buttons, named by their labels, in each slot. */
export interface ToolbarProps {
  readonly label: string;
  readonly start?: readonly string[] | undefined;
  readonly center?: readonly string[] | undefined;
  readonly end?: readonly string[] | undefined;
  readonly size?: ToolbarSize | undefined;
  readonly gap?: ToolbarGap | undefined;
  readonly variant?: SectionVariant | undefined;
  readonly dividers?: readonly ToolbarDivider[] | undefined;
}

export interface CollapsibleProps {
  readonly trigger: string;
  readonly body: string;
  readonly isOpen: boolean;
  readonly isDisabled?: boolean | undefined;
  readonly chevronPosition?: CollapsibleChevronPosition | undefined;
}

/** The kit items of a menu's options, in order. */
export const menuRowsOf = (options: readonly MenuOption[]): MenuRow[] =>
  options.flatMap((option) =>
    "type" in option
      ? option.type === "radio-group"
        ? [...option.items]
        : []
      : [option],
  );

export type Child = string | Node;

/**
 * Every node kind, by its `component`: what a case's tree is made of. Each
 * `components/<Name>/cases.ts` adds its own kinds with a module augmentation,
 * so no shared file lists them:
 *
 *   declare module "#parity/cases.ts" {
 *     interface NodeRegistry {
 *       readonly Button: { readonly props: ButtonProps; readonly children: readonly [] };
 *     }
 *   }
 *
 * `children` is `readonly []` for a leaf, `readonly Child[]` for a container,
 * or the component's own child kind (a `TabList`'s `Tab`s).
 */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type -- each component's cases.ts fills it by augmentation
export interface NodeRegistry {}

/** The node of one registered kind. */
export interface NodeOf<K extends keyof NodeRegistry> {
  readonly component: K;
  readonly props: NodeRegistry[K]["props"];
  readonly children: NodeRegistry[K]["children"];
}

export type Node =
  | { readonly [K in keyof NodeRegistry]: NodeOf<K> }[keyof NodeRegistry]
  | {
      readonly component: "Stack";
      readonly props: StackProps;
      readonly children: readonly Child[];
    }
  | {
      readonly component: "HStack";
      readonly props: HStackProps;
      readonly children: readonly Child[];
    }
  | {
      readonly component: "VStack";
      readonly props: VStackProps;
      readonly children: readonly Child[];
    }
  | {
      readonly component: "Text";
      readonly props: TextProps;
      readonly children: readonly Child[];
    }
  | {
      readonly component: "Card";
      readonly props: CardProps;
      readonly children: readonly Child[];
    }
  | {
      readonly component: "SegmentedControl";
      readonly props: SegmentedControlProps;
      readonly children: readonly SegmentedControlItemNode[];
    }
  | {
      readonly component: "Button";
      readonly props: ButtonProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "IconButton";
      readonly props: IconButtonProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "TextInput";
      readonly props: TextInputProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "TextArea";
      readonly props: TextAreaProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "Selector";
      readonly props: SelectorProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "Icon";
      readonly props: IconProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "TopNavItem";
      readonly props: TopNavItemProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "Banner";
      readonly props: BannerProps;
      readonly children: readonly Child[];
    }
  | {
      readonly component: "Dialog";
      readonly props: DialogProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "Tooltip";
      readonly props: TooltipProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "ToggleButtonGroup";
      readonly props: ToggleButtonGroupProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "Popover";
      readonly props: PopoverProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "AppShell";
      readonly props: AppShellProps;
      readonly children: readonly Child[];
    }
  | {
      readonly component: "TabList";
      readonly props: TabListProps;
      readonly children: readonly TabNode[];
    }
  | TabNode
  | {
      readonly component: "DropdownMenu";
      readonly props: DropdownMenuProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "ContextMenu";
      readonly props: ContextMenuProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "Toolbar";
      readonly props: ToolbarProps;
      readonly children: readonly [];
    }
  | {
      readonly component: "Collapsible";
      readonly props: CollapsibleProps;
      readonly children: readonly [];
    }
  | SegmentedControlItemNode;

export interface SegmentedControlItemNode {
  readonly component: "SegmentedControlItem";
  readonly props: SegmentedControlItemProps;
  readonly children: readonly [];
}

/**
 * A pseudo-class `scripts/parity.ts` puts on one element of the case before
 * its screenshot, the same on both pages. It forces `hover`, and `active`
 * with `hover` as a mouse press has it, through CDP; `focus-visible` is real keyboard focus, so each side's focus
 * handlers run and `:focus-within` follows, as a keyboard user sees it.
 */
export type PseudoState = "hover" | "focus-visible" | "active";

/**
 * `target` is the accessible name of the control the state lands on, unique
 * in the case, which both sides share whatever their DOM and roles. A focus
 * target is the control Tab reaches.
 */
export interface CaseState {
  readonly pseudo: PseudoState;
  readonly target: string;
  /** The state opens a popover, which the screenshot waits for. */
  readonly opensPopover?: boolean | undefined;
  /** A key pressed on the focused target, such as Enter to open a select. */
  readonly key?: string | undefined;
  /** A right click at the focused target's center, to open a context menu. */
  readonly rightClick?: boolean | undefined;
}

/**
 * A difference the port keeps for now, with its #51 rule. `scripts/parity.ts`
 * fails when the case stops differing, so a fixed one must drop it. `isBug`
 * marks one the port should fix.
 */
export interface ExpectedDiff {
  readonly reason: string;
  readonly isBug?: boolean;
}

/**
 * A node whose component owns state, which the gallery draws live: an
 * input's or a control's value, or a modal dialog's open state.
 */
export type LiveNode = Extract<
  Node,
  {
    readonly component:
      | "TextInput"
      | "TextArea"
      | "SegmentedControl"
      | "Dialog";
  }
>;

export const liveNode = ({ node }: Case): LiveNode | undefined =>
  node.component === "TextInput" ||
  node.component === "TextArea" ||
  node.component === "SegmentedControl" ||
  (node.component === "Dialog" && node.props.isModal === true)
    ? node
    : undefined;

export interface Case {
  /** Names the case's screenshot, so keep it stable. */
  readonly id: string;
  /** The width of the box the case draws in, in pixels. */
  readonly width: number;
  readonly node: Node;
  readonly state?: CaseState | undefined;
  readonly expectedDiff?: ExpectedDiff | undefined;
}

const keys = <K extends string>(record: Readonly<Record<K, unknown>>) =>
  Object.keys(record) as K[];

// The record's keys are the steps as strings, "0.5" among them.
const GAPS = Object.keys(spacingStepToToken)
  .map(Number)
  .toSorted((a, b) => a - b) as SpacingStep[];
const TYPES = keys(sizeByTypeStyles);
const COLORS = keys(colorStyles);
const SIZES = keys(sizeStyles);
const WEIGHTS = keys(weightStyles);
const CROSS = [
  "start",
  "center",
  "end",
  "stretch",
] as const satisfies readonly StackCrossAlignment[];
const MAIN = [
  "start",
  "center",
  "end",
  "between",
  "around",
  "evenly",
] as const satisfies readonly StackMainAlignment[];

const LONG =
  "A long line of text that runs well past the width of its box and gets cut";

const text = (children: string, props: TextProps = {}): Node => ({
  component: "Text",
  props,
  children: [children],
});
const stack = (props: StackProps, ...children: Child[]): Node => ({
  component: "Stack",
  props,
  children,
});
const hstack = (props: HStackProps, ...children: Child[]): Node => ({
  component: "HStack",
  props,
  children,
});
const vstack = (props: VStackProps, ...children: Child[]): Node => ({
  component: "VStack",
  props,
  children,
});

const segmented = (
  props: SegmentedControlProps,
  ...items: SegmentedControlItemProps[]
): Node => ({
  component: "SegmentedControl",
  props,
  children: items.map((item) => ({
    component: "SegmentedControlItem",
    props: item,
    children: [],
  })),
});
const SEGMENTS = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
] as const;
const SEGMENTED_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly SegmentedControlSize[];

const card = (props: CardProps, ...children: Child[]): Node => ({
  component: "Card",
  props,
  children,
});
/** A title and a secondary line, which the theme recolors on a tinted card. */
const cardBody = () =>
  vstack(
    { gap: 1 },
    text("Card title", { type: "label" }),
    text("Secondary text", { color: "secondary" }),
  );
const CARD_VARIANTS = [
  "default",
  "transparent",
  "muted",
  "blue",
  "cyan",
  "gray",
  "green",
  "orange",
  "pink",
  "purple",
  "red",
  "teal",
  "yellow",
] as const satisfies readonly CardVariant[];
const CARD_ELEVATIONS = [
  "none",
  "low",
  "med",
  "high",
] as const satisfies readonly CardElevation[];

const button = (props: ButtonProps): Node => ({
  component: "Button",
  props,
  children: [],
});
const iconButton = (props: IconButtonProps): Node => ({
  component: "IconButton",
  props,
  children: [],
});
const BUTTON_VARIANTS = [
  "primary",
  "secondary",
  "ghost",
  "destructive",
] as const satisfies readonly ButtonVariant[];
const BUTTON_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly ButtonSize[];
const BUTTON_ELEVATIONS = [
  "low",
  "med",
  "high",
] as const satisfies readonly ButtonElevation[];
const STAR = "★";

type TextInputCase = Partial<Omit<TextInputProps, "props">> & {
  readonly props?: Partial<TextInputProps["props"]> | undefined;
};
const textInput = ({ props, ...look }: TextInputCase = {}): Node => ({
  component: "TextInput",
  props: { label: "Name", ...look, props: { value: "Ada Lovelace", ...props } },
  children: [],
});
const textInputStatus = (
  type: TextInputStatusType,
  message?: string,
): TextInputCase =>
  type === "error"
    ? { props: { invalid: true }, error: message }
    : { status: { type, message } };
const TEXT_INPUT_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TextInputSize[];
const TEXT_INPUT_STATUSES = [
  "error",
  "warning",
  "success",
] as const satisfies readonly TextInputStatusType[];
const TEXT_INPUT_STATUS_VARIANTS = [
  "attached",
  "detached",
] as const satisfies readonly TextInputStatusVariant[];

type TextAreaCase = Partial<Omit<TextAreaProps, "props">> & {
  readonly props?: Partial<TextAreaProps["props"]> | undefined;
};
const PROSE = "A tall, thin portrait.\nSoft window light from the left.";
const textArea = ({ props, ...look }: TextAreaCase = {}): Node => ({
  component: "TextArea",
  props: { label: "Prompt", ...look, props: { value: PROSE, ...props } },
  children: [],
});
const textAreaStatus = (
  type: TextInputStatusType,
  message?: string,
): TextAreaCase =>
  type === "error"
    ? { props: { invalid: true }, error: message }
    : { status: { type, message } };
const TEXT_AREA_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TextAreaSize[];

type SelectorCase = Partial<Omit<SelectorProps, "props">> & {
  readonly props?: Partial<SelectorProps["props"]> | undefined;
};
const REFERENCES = [
  { value: "none", label: "None" },
  { value: "own", label: "This folder's prompt" },
  { value: "portrait", label: "Portrait, window light" },
];
const selector = ({ props, ...look }: SelectorCase = {}): Node => ({
  component: "Selector",
  props: {
    label: "Reference",
    ...look,
    props: { items: REFERENCES, value: "own", ...props },
  },
  children: [],
});
const SELECTOR_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly SelectorSize[];

const icon = (props: Partial<IconProps> = {}): Node => ({
  component: "Icon",
  props: { icon: ChevronDown, ...props },
  children: [],
});
const ICON_SIZES = [
  "xsm",
  "sm",
  "md",
  "lg",
] as const satisfies readonly IconSize[];
const ICON_COLORS = [
  "inherit",
  "primary",
  "secondary",
  "disabled",
  "accent",
  "error",
  "success",
  "purple",
] as const satisfies readonly IconColor[];

const navItem = (props: Partial<TopNavItemProps> = {}): Node => ({
  component: "TopNavItem",
  props: { label: "Stash", href: "#stash", ...props },
  children: [],
});

const banner = (
  props: Partial<BannerProps> = {},
  ...children: Child[]
): Node => ({
  component: "Banner",
  props: {
    status: "error",
    title: "Action failed",
    description: "Downloads is read-only",
    ...props,
  },
  children,
});
const BANNER_STATUSES = [
  "info",
  "warning",
  "error",
  "success",
] as const satisfies readonly BannerStatus[];
const BANNER_CONTAINERS = [
  "card",
  "section",
] as const satisfies readonly BannerContainer[];
const BANNER_ELEVATIONS = [
  "low",
  "med",
  "high",
] as const satisfies readonly BannerElevation[];
const DISMISS = [{ label: "Dismiss" }] as const satisfies ButtonProps[];

const BODY =
  "The whole folder moves to the Trash, with every image and note in it.";
const HEADER = {
  title: "Trash folder?",
  subtitle: "Stash/models/model-001",
  hasClose: true,
} as const;
const FOOTER = {
  buttons: [
    { label: "Cancel", variant: "ghost" },
    { label: "Move to Trash", variant: "destructive" },
  ],
} as const satisfies DialogProps["footer"];
const dialog = (props: Partial<DialogProps> = {}): Node => ({
  component: "Dialog",
  props: { dialog: {}, header: HEADER, body: BODY, footer: FOOTER, ...props },
  children: [],
});
const DIALOG_WIDTHS = [320, 560, 720] as const;
/**
 * A modal dialog with nothing to type in focuses its first control, the
 * close button, and the page has had no pointer yet, so the focus is
 * `:focus-visible` and the kit's tooltip opens on it.
 */
const CLOSE_TOOLTIP = {
  reason:
    "The kit's dialog focuses the close button on open, and the kit's tooltip opens on keyboard-visible focus; Astryx's opens only for focus the user moved",
} as const satisfies ExpectedDiff;

const three = () => [text("One"), text("Two"), text("Three")];
/** Three texts of different heights, so cross-axis alignment shows. */
const tall = () => [
  text("Tall", { type: "display-2" }),
  text("Body"),
  text("Small", { type: "supporting" }),
];

/** Wide enough for Astryx's shell to lay out as it does above `md`. */
const SHELL_W = 720;

const APP_SHELL_VARIANTS = [
  "wash",
  "surface",
  "section",
  "elevated",
] as const satisfies readonly AppShellVariant[];

const appShell = (props: Partial<AppShellProps> = {}): Node => ({
  component: "AppShell",
  props: {
    contentPadding: 4,
    topNav: hstack(
      { padding: 2, gap: 2, vAlign: "center" },
      text("xnotes", { weight: "semibold" }),
    ),
    ...props,
  },
  children: [text("The panes go here.")],
});

const TAB_LIST_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TabListSize[];

const tabList = (
  props: Partial<TabListProps> = {},
  ...tabs: TabProps[]
): Node => ({
  component: "TabList",
  props: { value: "left", "aria-label": "Panes", ...props },
  children: (tabs.length > 0
    ? tabs
    : [
        { value: "left", label: "A · stash" },
        { value: "right", label: "B · review" },
      ]
  ).map((tab) => ({ component: "Tab", props: tab, children: [] })),
});

const STATES = [
  "hover",
  "focus-visible",
  "active",
] as const satisfies readonly PseudoState[];
/** Padded, so a focus ring outside the control falls inside the screenshot. */
const ringRoom = (child: Node): Node =>
  vstack({ padding: 2, hAlign: "start" }, child);

/**
 * Room above and below for the tooltip, off the page's edges. Aligned to the
 * start, where both sides place it at the button's own edge, a whole pixel
 * in from the box's, so its text rasterizes alike; centered, the button is
 * centered too.
 */
const tooltip = (props: Partial<TooltipProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: props.align === "center" ? "center" : "start" },
    {
      component: "Tooltip",
      props: {
        content: "Move to Trash",
        button: { label: "Trash", variant: "secondary" },
        align: "start",
        ...props,
      },
      children: [],
    },
  );
const MODES = [
  { value: "move", label: "Move" },
  { value: "copy", label: "Copy" },
  { value: "link", label: "Link" },
] as const;
const toggleGroup = (
  props: Partial<Omit<ToggleButtonGroupProps, "props">> & {
    readonly props?: Partial<ToggleButtonGroupProps["props"]>;
  } = {},
): Node => ({
  component: "ToggleButtonGroup",
  props: {
    label: "Transfer mode",
    items: MODES,
    ...props,
    props: { value: ["move"], ...props.props },
  },
  children: [],
});

/** Room below the trigger for the popup, off the page's edges. */
const popover = (props: Partial<PopoverProps> = {}): Node =>
  vstack(
    { padding: 2, hAlign: "start", minHeight: 200 },
    {
      component: "Popover",
      props: {
        content: "Saved prompts show here.",
        label: "Prompt library",
        button: { label: "Prompt library", variant: "ghost" },
        ...props,
      },
      children: [],
    },
  );
const OPEN_POPOVER = {
  pseudo: "focus-visible",
  target: "Prompt library",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

const LONG_TOOLTIP =
  "Send the selection, or the folder when nothing is selected, and a prompt to ChatGPT, then keep the replies beside the originals";

const ACTIONS = [
  { value: "rename", label: "Rename" },
  { value: "duplicate", label: "Duplicate", endContent: "⌘D" },
  { value: "archive", label: "Archive", disabled: true },
  { type: "divider" },
  { value: "trash", label: "Move to Trash", variant: "destructive" },
] as const satisfies readonly MenuOption[];
const ROOTS = [
  {
    type: "radio-group",
    label: "Root folder",
    items: [
      { value: "stash", label: "stash", checked: true },
      { value: "downloads", label: "downloads", checked: false },
      { value: "notes", label: "notes", checked: false, disabled: true },
    ],
  },
] as const satisfies readonly MenuOption[];

/** Room below for the menu, off the page's edges. */
const dropdownMenu = (props: Partial<DropdownMenuProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: "start", minHeight: 300 },
    {
      component: "DropdownMenu",
      props: { trigger: "Actions", items: ACTIONS, ...props },
      children: [],
    },
  );
const contextMenu = (props: Partial<ContextMenuProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: "start", minHeight: 300 },
    {
      component: "ContextMenu",
      props: { area: "Folder", items: ACTIONS, ...props },
      children: [],
    },
  );
const toolbar = (props: Partial<ToolbarProps> = {}): Node => ({
  component: "Toolbar",
  props: { label: "Image actions", start: ["Copy", "Move"], ...props },
  children: [],
});
const collapsible = (props: Partial<CollapsibleProps> = {}): Node => ({
  component: "Collapsible",
  props: {
    trigger: "Folders",
    body: "clogs-001, alicia-orig-002",
    isOpen: true,
    ...props,
  },
  children: [],
});
/** Measured on the first row, which both sides highlight on open. */
const MENU_HIGHLIGHT = {
  reason:
    "The highlighted first row's fill is one level of 255 lighter on the port (39 against 38), and two of its pixels pass the threshold",
} as const satisfies ExpectedDiff;
const MENU_OPEN = {
  pseudo: "focus-visible",
  target: "Actions",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

const modules = import.meta.glob<{ readonly cases: readonly Case[] }>(
  "./components/*/cases.ts",
  { eager: true },
);

const LEGACY_CASES: readonly Case[] = [
  ...GAPS.map((gap) => ({
    id: `hstack-gap-${String(gap)}`,
    width: W,
    node: hstack({ gap }, ...three()),
  })),
  ...GAPS.map((gap) => ({
    id: `vstack-gap-${String(gap)}`,
    width: W,
    node: vstack({ gap }, ...three()),
  })),
  ...CROSS.map((vAlign) => ({
    id: `hstack-valign-${vAlign}`,
    width: W,
    node: hstack({ gap: 2, vAlign }, ...tall()),
  })),
  ...MAIN.map((hAlign) => ({
    id: `hstack-halign-${hAlign}`,
    width: W,
    node: hstack({ hAlign }, ...three()),
  })),
  ...CROSS.map((hAlign) => ({
    id: `vstack-halign-${hAlign}`,
    width: W,
    node: vstack({ gap: 1, hAlign }, ...three()),
  })),
  ...MAIN.map((vAlign) => ({
    id: `vstack-valign-${vAlign}`,
    width: W,
    node: vstack({ height: 160, vAlign }, ...three()),
  })),
  {
    id: "stack-horizontal-align",
    width: W,
    node: stack(
      { direction: "horizontal", justify: "end", align: "center", gap: 2 },
      ...tall(),
    ),
  },
  {
    id: "stack-padding",
    width: W,
    node: stack({ padding: 4 }, text("Padding 4")),
  },
  {
    id: "stack-padding-axes",
    width: W,
    node: stack(
      { padding: 1, paddingInline: 6, paddingBlockEnd: 8 },
      text("Inline 6, block-start 1, block-end 8"),
    ),
  },
  {
    id: "stack-padding-edges",
    width: W,
    node: stack(
      {
        paddingInlineStart: 10,
        paddingInlineEnd: 0.5,
        paddingBlockStart: 3,
        paddingBlockEnd: 1.5,
      },
      text("Each edge its own step"),
    ),
  },
  {
    id: "hstack-wrap",
    width: 160,
    node: hstack(
      { gap: 2, wrap: "wrap" },
      ...["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot"].map((word) =>
        text(word),
      ),
    ),
  },
  {
    id: "vstack-sizes",
    width: W,
    node: vstack(
      { width: 200, minHeight: 120, maxWidth: "50%", hAlign: "end" },
      ...three(),
    ),
  },
  {
    // The text after the stack shows through any overflow the stack lets out.
    id: "vstack-scrollable",
    width: W,
    node: vstack(
      {},
      vstack(
        { height: 60, isScrollable: true, gap: 2 },
        ...three(),
        text("Four"),
      ),
      text("After the stack"),
    ),
  },
  {
    id: "vstack-nested",
    width: W,
    node: vstack(
      { gap: 3, padding: 2 },
      text("Heading", { type: "display-3" }),
      hstack(
        { gap: 1, vAlign: "center" },
        text("Label", { type: "label" }),
        text("supporting", { type: "supporting" }),
      ),
      text(LONG, { maxLines: 2 }),
    ),
  },
  ...TYPES.map((type) => ({
    id: `text-type-${type}`,
    width: W,
    node: text("The quick brown fox 0123", { type }),
  })),
  ...COLORS.map((color) => ({
    id: `text-color-${color}`,
    width: W,
    node: text("The quick brown fox", { color }),
  })),
  ...SIZES.map((size) => ({
    id: `text-size-${size}`,
    width: W,
    node: text("Size", { size }),
  })),
  ...WEIGHTS.map((weight) => ({
    id: `text-weight-${weight}`,
    width: W,
    node: text("Weight", { weight }),
  })),
  {
    id: "text-maxlines-1",
    width: 200,
    node: text(LONG, { maxLines: 1 }),
  },
  {
    id: "text-maxlines-2",
    width: 200,
    node: text(LONG, { maxLines: 2 }),
  },
  {
    id: "text-maxlines-1-break-word",
    width: 200,
    node: text(LONG, { maxLines: 1, wordBreak: "break-word" }),
  },
  ...(["center", "end"] as const).map((justify) => ({
    id: `text-justify-${justify}`,
    width: W,
    node: text("Justified", { justify, display: "block" }),
  })),
  {
    id: "text-strikethrough",
    width: W,
    node: text("Struck through", { hasStrikethrough: true }),
  },
  {
    id: "text-tabular-numbers",
    width: W,
    node: text("1111 8888", { hasTabularNumbers: true }),
  },
  {
    id: "text-balance",
    width: 200,
    node: text(LONG, { textWrap: "balance" }),
  },
  {
    id: "text-as-p",
    width: W,
    node: text("A paragraph", { as: "p", type: "large" }),
  },
  ...SEGMENTED_SIZES.map((size) => ({
    id: `segmented-size-${size}`,
    width: W,
    node: segmented(
      { props: { value: "medium" }, label: "Size", size },
      ...SEGMENTS,
    ),
  })),
  {
    id: "segmented-item-disabled",
    width: W,
    node: segmented(
      { props: { value: "small" }, label: "Size" },
      ...SEGMENTS.map((item) => ({
        ...item,
        disabled: item.value === "large",
      })),
    ),
  },
  {
    id: "segmented-disabled",
    width: W,
    node: segmented(
      { props: { value: "small", disabled: true }, label: "Size" },
      ...SEGMENTS,
    ),
  },
  {
    id: "segmented-fill",
    width: W,
    node: segmented(
      { props: { value: "large" }, label: "Size", layout: "fill" },
      ...SEGMENTS,
    ),
  },
  {
    id: "segmented-narrow",
    width: 120,
    node: segmented({ props: { value: "small" }, label: "Size" }, ...SEGMENTS),
  },
  {
    id: "segmented-icon",
    width: W,
    node: segmented(
      { props: { value: "grid" }, label: "View" },
      { value: "grid", label: "Grid", icon: "▦" },
      { value: "list", label: "List", icon: "☰", isLabelHidden: true },
    ),
  },
  ...CARD_VARIANTS.map((variant) => ({
    id: `card-variant-${variant}`,
    width: W,
    node: card({ variant }, cardBody()),
  })),
  // Padded, so the shadow falls inside the screenshot.
  ...CARD_ELEVATIONS.map((elevation) => ({
    id: `card-elevation-${elevation}`,
    width: W,
    node: vstack({ padding: 6 }, card({ elevation }, cardBody())),
  })),
  ...([0, 2, 6] as const).map((padding) => ({
    id: `card-padding-${String(padding)}`,
    width: W,
    node: card({ padding }, cardBody()),
  })),
  {
    id: "card-padding-muted",
    width: W,
    node: card({ padding: 6, variant: "muted" }, cardBody()),
  },
  {
    // Set against the end, so the inline-end padding places it.
    id: "card-text-end",
    width: W,
    node: card({}, text("End", { justify: "end", display: "block" })),
  },
  {
    // `minWidth: 0` lets the card shrink in a row below its nowrap text.
    id: "card-in-row",
    width: W,
    node: hstack({ gap: 2 }, card({}, text(LONG, { maxLines: 1 }))),
  },
  {
    id: "card-sizes",
    width: W,
    node: card({ width: 200, minHeight: 120, maxWidth: "50%" }, cardBody()),
  },
  {
    // A fixed height scrolls; the text after the card shows any overflow.
    id: "card-fixed-height",
    width: W,
    node: vstack(
      { gap: 2 },
      card({ height: 72 }, cardBody(), text("Third line"), text("Fourth")),
      text("After the card"),
    ),
  },
  ...BUTTON_VARIANTS.flatMap((variant) =>
    BUTTON_SIZES.flatMap((size) => [
      {
        id: `button-${variant}-${size}`,
        width: W,
        node: button({ label: "Save changes", variant, size }),
      },
      {
        id: `button-${variant}-${size}-icon`,
        width: W,
        node: button({ label: "Star", icon: STAR, variant, size }),
      },
      {
        id: `icon-button-${variant}-${size}`,
        width: W,
        node: iconButton({ label: "Star", icon: STAR, variant, size }),
      },
    ]),
  ),
  ...BUTTON_VARIANTS.flatMap((variant) => [
    {
      id: `button-${variant}-disabled`,
      width: W,
      node: button({
        label: "Save changes",
        variant,
        props: { disabled: true },
      }),
    },
    {
      id: `icon-button-${variant}-disabled`,
      width: W,
      node: iconButton({
        label: "Star",
        icon: STAR,
        variant,
        props: { disabled: true },
      }),
    },
  ]),
  // A spinner over the hidden label, in the variant's own colors.
  ...BUTTON_VARIANTS.flatMap((variant) => [
    {
      id: `button-${variant}-loading`,
      width: W,
      node: button({ label: "Save changes", variant, isLoading: true }),
    },
    {
      id: `icon-button-${variant}-loading`,
      width: W,
      node: iconButton({ label: "Star", icon: STAR, variant, isLoading: true }),
    },
  ]),
  {
    id: "button-loading-disabled",
    width: W,
    node: button({
      label: "Save changes",
      variant: "primary",
      isLoading: true,
      props: { disabled: true },
    }),
  },
  {
    id: "button-loading-lg-icon",
    width: W,
    node: button({ label: "Star", icon: STAR, size: "lg", isLoading: true }),
  },
  {
    id: "button-icon-only-prop",
    width: W,
    node: button({ label: "Star", icon: STAR, isIconOnly: true }),
  },
  {
    id: "button-end-content",
    width: W,
    node: button({ label: "Next", endContent: "→" }),
  },
  {
    id: "button-width",
    width: W,
    node: button({ label: "Wide", width: 240 }),
  },
  {
    // `maxWidth: 100%` and the label's ellipsis cut a long label.
    id: "button-narrow",
    width: 120,
    node: button({ label: LONG }),
  },
  // Padded, so the shadow falls inside the screenshot.
  ...BUTTON_ELEVATIONS.map((elevation) => ({
    id: `button-elevation-${elevation}`,
    width: W,
    node: vstack(
      { padding: 6, hAlign: "start" },
      button({ label: "Floating", elevation }),
    ),
  })),
  ...TEXT_INPUT_SIZES.map((size) => ({
    id: `text-input-size-${size}`,
    width: W,
    node: textInput({ size }),
  })),
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.flatMap((type) => [
      {
        id: `text-input-status-${statusVariant}-${type}`,
        width: W,
        node: textInput({ ...textInputStatus(type), statusVariant }),
      },
      {
        id: `text-input-status-${statusVariant}-${type}-message`,
        width: W,
        node: textInput({
          ...textInputStatus(type, `The ${type} message`),
          statusVariant,
          description: "As it appears on your profile",
        }),
      },
    ]),
  ),
  ...TEXT_INPUT_SIZES.map((size) => ({
    // The message box tucks under half the input's height.
    id: `text-input-status-message-size-${size}`,
    width: W,
    node: textInput({ size, ...textInputStatus("error", "Taken") }),
  })),
  {
    // A long unbroken message wraps inside the field.
    id: "text-input-status-message-long",
    width: 120,
    node: textInput({
      status: { type: "warning", message: LONG },
      statusVariant: "detached",
    }),
  },
  {
    id: "text-input-status-message-disabled",
    width: W,
    node: textInput({
      props: { disabled: true, invalid: true },
      error: "Taken",
    }),
  },
  {
    id: "text-input-description",
    width: W,
    node: textInput({ description: "As it appears on your profile" }),
  },
  {
    id: "text-input-placeholder",
    width: W,
    node: textInput({ props: { value: "" }, placeholder: "Full name" }),
  },
  {
    id: "text-input-disabled",
    width: W,
    node: textInput({ props: { disabled: true }, description: "Locked" }),
  },
  {
    id: "text-input-disabled-placeholder",
    width: W,
    node: textInput({
      props: { disabled: true, value: "" },
      placeholder: "Full name",
    }),
  },
  {
    id: "text-input-read-only",
    width: W,
    node: textInput({ isReadOnly: true }),
  },
  {
    id: "text-input-required",
    width: W,
    node: textInput({ isRequired: true }),
  },
  {
    id: "text-input-optional",
    width: W,
    node: textInput({ isOptional: true }),
  },
  {
    // The label and description take no space, so the input sits at the top.
    id: "text-input-label-hidden",
    width: W,
    node: textInput({ isLabelHidden: true, description: "Hidden too" }),
  },
  {
    id: "text-input-width",
    width: W,
    node: textInput({ width: 200 }),
  },
  {
    // `minWidth: 0` on the field and the input lets the row shrink them.
    id: "text-input-narrow",
    width: 120,
    node: textInput({ props: { value: LONG } }),
  },
  ...TEXT_AREA_SIZES.map((size) => ({
    id: `text-area-size-${size}`,
    width: W,
    node: textArea({ size }),
  })),
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.flatMap((type) => [
      {
        id: `text-area-status-${statusVariant}-${type}`,
        width: W,
        node: textArea({ ...textAreaStatus(type), statusVariant }),
      },
      {
        id: `text-area-status-${statusVariant}-${type}-message`,
        width: W,
        node: textArea({
          ...textAreaStatus(type, `The ${type} message`),
          statusVariant,
          description: "Describe the picture",
        }),
      },
    ]),
  ),
  {
    id: "text-area-description",
    width: W,
    node: textArea({ description: "Describe the picture" }),
  },
  {
    id: "text-area-placeholder",
    width: W,
    node: textArea({ props: { value: "" }, placeholder: "A prompt" }),
  },
  {
    id: "text-area-disabled",
    width: W,
    node: textArea({ props: { disabled: true }, description: "Locked" }),
  },
  {
    id: "text-area-read-only",
    width: W,
    node: textArea({ isReadOnly: true }),
  },
  {
    id: "text-area-required",
    width: W,
    node: textArea({ isRequired: true }),
  },
  {
    id: "text-area-optional",
    width: W,
    node: textArea({ isOptional: true }),
  },
  {
    id: "text-area-label-hidden",
    width: W,
    node: textArea({ isLabelHidden: true }),
  },
  {
    id: "text-area-rows",
    width: W,
    node: textArea({ rows: 6 }),
  },
  {
    id: "text-area-width",
    width: W,
    node: textArea({ width: 200 }),
  },
  {
    id: "text-area-long",
    width: 120,
    node: textArea({ props: { value: LONG } }),
  },
  ...ICON_SIZES.map((size) => ({
    id: `icon-size-${size}`,
    width: W,
    node: icon({ size }),
  })),
  ...ICON_COLORS.map((color) => ({
    id: `icon-color-${color}`,
    width: W,
    node: icon({ color, size: "lg" }),
  })),
  ...Object.entries({ Folder, Compass, Ellipsis }).map(([name, glyph]) => ({
    id: `icon-glyph-${name.toLowerCase()}`,
    width: W,
    node: icon({ icon: glyph, size: "lg", label: name }),
  })),
  {
    // Beside a label, as the path draws its root folder.
    id: "icon-in-button",
    width: W,
    node: hstack(
      { gap: 2, vAlign: "center" },
      icon({ size: "sm" }),
      text("Folder", { type: "label" }),
    ),
  },
  {
    id: "top-nav-item",
    width: W,
    node: navItem(),
  },
  {
    id: "top-nav-item-selected",
    width: W,
    node: navItem({ isSelected: true }),
  },
  {
    id: "top-nav-item-disabled",
    width: W,
    node: navItem({ isDisabled: true }),
  },
  {
    id: "top-nav-item-icon",
    width: W,
    node: navItem({ icon: Folder, isSelected: true }),
  },
  {
    id: "top-nav-item-icon-only",
    width: W,
    node: navItem({ icon: Compass, label: "Explore", isIconOnly: true }),
  },
  {
    // A row of items, as a header draws them.
    id: "top-nav-item-row",
    width: W,
    node: hstack(
      { gap: 1, vAlign: "center" },
      navItem({ isSelected: true }),
      navItem({ label: "Downloads", href: "#downloads" }),
      navItem({ label: "Review", href: "#review" }),
    ),
  },
  ...BANNER_STATUSES.map((status) => ({
    id: `banner-status-${status}`,
    width: W,
    node: banner({ status }),
  })),
  ...BANNER_CONTAINERS.map((container) => ({
    id: `banner-container-${container}`,
    width: W,
    node: banner({ container, endContent: DISMISS }),
  })),
  // Padded, so the shadow falls inside the screenshot.
  ...BANNER_ELEVATIONS.map((elevation) => ({
    id: `banner-elevation-${elevation}`,
    width: W,
    node: vstack({ padding: 6 }, banner({ elevation })),
  })),
  {
    id: "banner-title-only",
    width: W,
    node: banner({ description: undefined }),
  },
  {
    // A title with actions and no description centers in the row.
    id: "banner-single-line",
    width: W,
    node: banner({ description: undefined, endContent: DISMISS }),
  },
  {
    id: "banner-ghost-end",
    width: W,
    node: banner({ endContent: [{ label: "Retry", variant: "ghost" }] }),
  },
  {
    id: "banner-actions",
    width: 400,
    node: banner({
      status: "warning",
      endContent: [
        { label: "Cancel", variant: "ghost" },
        { label: "Discard" },
        { label: "Save", variant: "primary" },
      ],
    }),
  },
  {
    // The end area wraps below the text when the row is too narrow.
    id: "banner-narrow",
    width: 200,
    node: banner({ description: LONG, endContent: DISMISS }),
  },
  {
    id: "banner-alert",
    width: W,
    node: banner({ role: "alert", "aria-label": "Action failed" }),
  },
  ...BANNER_STATUSES.map((status) => ({
    id: `banner-content-${status}`,
    width: W,
    node: banner({ status }, text("Details below the header.")),
  })),
  ...BANNER_CONTAINERS.map((container) => ({
    id: `banner-content-container-${container}`,
    width: W,
    node: banner({ container, endContent: DISMISS }, text("One detail.")),
  })),
  {
    id: "banner-content-elevated",
    width: W,
    node: vstack(
      { padding: 6 },
      banner({ elevation: "med" }, text("One detail.")),
    ),
  },
  {
    id: "banner-content-rows",
    width: 400,
    node: banner(
      {
        status: "success",
        title: "Upload ready",
        description: undefined,
        endContent: DISMISS,
      },
      vstack(
        { gap: 3 },
        text("https://example.com/i/one.png"),
        text("example dot com/i/one", { type: "supporting" }),
      ),
    ),
  },
  ...DIALOG_WIDTHS.map((width) => ({
    id: `dialog-width-${String(width)}`,
    width,
    node: dialog({ dialog: { width } }),
  })),
  {
    // Astryx's default width, 400.
    id: "dialog-default",
    width: 400,
    node: dialog(),
  },
  ...([2, 6] as const).map((padding) => ({
    id: `dialog-padding-${String(padding)}`,
    width: 400,
    node: dialog({ dialog: { padding } }),
  })),
  {
    id: "dialog-title-only",
    width: 400,
    node: dialog({ header: { title: "Rename folder" } }),
  },
  {
    id: "dialog-no-close",
    width: 400,
    node: dialog({
      header: { title: "Rename folder", subtitle: "Stash/models/model-001" },
    }),
  },
  {
    id: "dialog-dividers",
    width: 400,
    node: dialog({
      header: { ...HEADER, hasDivider: true },
      footer: { ...FOOTER, hasDivider: true },
    }),
  },
  {
    // Without a header or footer, the content takes the outer padding.
    id: "dialog-body-only",
    width: 400,
    node: {
      component: "Dialog",
      props: { dialog: {}, body: BODY },
      children: [],
    },
  },
  {
    id: "dialog-no-footer",
    width: 400,
    node: {
      component: "Dialog",
      props: { dialog: {}, header: HEADER, body: BODY },
      children: [],
    },
  },
  {
    // The content scrolls inside the dialog's maximum height.
    id: "dialog-max-height",
    width: 400,
    node: dialog({
      dialog: { maxHeight: 160 },
      body: `${BODY} ${BODY} ${BODY}`,
    }),
  },
  {
    id: "dialog-long-title",
    width: 400,
    node: dialog({ header: { ...HEADER, title: LONG } }),
  },
  // Modal: the frame's fill, corners and shadow over the backdrop. A
  // centered dialog's height is whole pixels, since text at a fractional top
  // rasterizes a pixel apart in the two top layers.
  {
    id: "dialog-modal",
    width: 400,
    node: dialog({ isModal: true, header: { title: "Trash folder?" } }),
  },
  {
    id: "dialog-modal-width-560",
    expectedDiff: CLOSE_TOOLTIP,
    width: 560,
    node: dialog({
      isModal: true,
      header: { title: "Trash folder?", hasClose: true },
      dialog: { width: 560 },
    }),
  },
  {
    id: "dialog-modal-max-height",
    expectedDiff: CLOSE_TOOLTIP,
    width: 400,
    node: dialog({
      isModal: true,
      dialog: { maxHeight: 160 },
      body: `${BODY} ${BODY} ${BODY}`,
    }),
  },
  {
    id: "dialog-modal-position",
    expectedDiff: CLOSE_TOOLTIP,
    width: 400,
    node: dialog({
      isModal: true,
      dialog: { position: { top: 40, start: 40 } },
    }),
  },
  {
    id: "dialog-modal-fullscreen",
    expectedDiff: CLOSE_TOOLTIP,
    width: 400,
    node: dialog({ isModal: true, dialog: { variant: "fullscreen" } }),
  },
  ...(
    [
      ["tooltip-top", tooltip(), undefined],
      ["tooltip-bottom", tooltip({ side: "bottom" }), undefined],
      [
        "tooltip-center",
        tooltip({ align: "center" }),
        "The kit centers the popup by its whole-pixel width, so it sits a tenth of a pixel from Astryx's, and its text rasterizes apart",
      ],
      // Too tall for the room above: it flips below, wrapped at 300px.
      [
        "tooltip-long",
        tooltip({ content: LONG_TOOLTIP, align: "center" }),
        undefined,
      ],
    ] as const
  ).map(([id, node, reason]) => ({
    id,
    width: 400,
    node,
    state: {
      pseudo: "focus-visible" as const,
      target: "Trash",
      opensPopover: true,
    },
    ...(reason !== undefined && { expectedDiff: { reason } }),
  })),
  ...SELECTOR_SIZES.map((size) => ({
    id: `selector-size-${size}`,
    width: W,
    node: selector({ size }),
  })),
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `selector-status-${statusVariant}-${type}`,
      width: W,
      node: selector({
        ...(type === "error"
          ? { props: { invalid: true }, error: `The ${type} message` }
          : { status: { type, message: `The ${type} message` } }),
        statusVariant,
      }),
    })),
  ),
  {
    id: "selector-description",
    width: W,
    node: selector({ description: "Copied into the prompt" }),
  },
  {
    id: "selector-placeholder",
    width: W,
    node: selector({ props: { value: null, placeholder: "Pick a prompt" } }),
  },
  {
    id: "selector-disabled",
    width: W,
    node: selector({ props: { disabled: true } }),
  },
  {
    id: "selector-read-only",
    width: W,
    node: selector({ props: { readOnly: true } }),
  },
  {
    id: "selector-required",
    width: W,
    node: selector({ isRequired: true }),
  },
  {
    id: "selector-label-hidden",
    width: W,
    node: selector({ isLabelHidden: true }),
  },
  {
    id: "selector-width",
    width: W,
    node: selector({ width: 200 }),
  },
  {
    // A long value ellipsizes before the chevron.
    id: "selector-long",
    width: 200,
    node: selector({ props: { value: "portrait" } }),
  },
  ...SELECTOR_SIZES.map((size) => ({
    // Enter opens the list over the trigger, the selected option over the
    // value, with the keyboard's ring on it.
    id: `selector-open-${size}`,
    width: W,
    node: vstack({ padding: 10, hAlign: "start" }, selector({ size })),
    state: {
      pseudo: "focus-visible" as const,
      target: "Reference",
      opensPopover: true,
      key: "Enter",
    },
    expectedDiff: {
      reason:
        "The kit lays the selected option's text exactly over the trigger's value; Astryx's overlay lands it a border width higher, so the list sits a pixel apart",
    },
  })),
  ...STATES.flatMap((pseudo) => [
    ...BUTTON_VARIANTS.flatMap((variant) => [
      {
        id: `button-${variant}-${pseudo}`,
        width: W,
        node: ringRoom(button({ label: "Save changes", variant })),
        state: { pseudo, target: "Save changes" },
      },
      {
        id: `icon-button-${variant}-${pseudo}`,
        width: W,
        node: ringRoom(iconButton({ label: "Star", icon: STAR, variant })),
        state: { pseudo, target: "Star" },
      },
    ]),
    {
      // Focus lands on the selected segment, the group's one tab stop; a
      // pointer presses one that is not selected.
      id: `segmented-${pseudo}`,
      width: W,
      node: ringRoom(
        segmented({ props: { value: "medium" }, label: "Size" }, ...SEGMENTS),
      ),
      state: {
        pseudo,
        target: pseudo === "focus-visible" ? "Medium" : "Small",
      },
      ...(pseudo === "focus-visible" && {
        expectedDiff: {
          reason:
            "Astryx shows its arrow-key hint popover on first keyboard focus; the kit's RadioGroup has no hint, and the port takes the kit's behavior as it is",
        },
      }),
    },
    {
      id: `top-nav-item-${pseudo}`,
      width: W,
      node: ringRoom(navItem()),
      state: { pseudo, target: "Stash" },
    },
    {
      id: `top-nav-item-selected-${pseudo}`,
      width: W,
      node: ringRoom(navItem({ isSelected: true })),
      state: { pseudo, target: "Stash" },
    },
    {
      id: `text-input-${pseudo}`,
      width: W,
      node: ringRoom(textInput()),
      state: { pseudo, target: "Name" },
    },
    {
      id: `text-input-status-error-${pseudo}`,
      width: W,
      node: ringRoom(textInput(textInputStatus("error", "Taken"))),
      state: { pseudo, target: "Name" },
    },
    {
      id: `selector-${pseudo}`,
      width: W,
      node: ringRoom(selector()),
      state: { pseudo, target: "Reference" },
      ...(pseudo !== "focus-visible" && {
        expectedDiff: {
          reason:
            "CDP forces the state on the combobox alone: here it is the bordered box, which draws its hover ring; Astryx's is a button inside the box, whose ring a real pointer shows and a forced one does not",
        },
      }),
    },
    {
      id: `text-area-${pseudo}`,
      width: W,
      node: ringRoom(textArea()),
      state: { pseudo, target: "Prompt" },
    },
    {
      id: `text-area-status-error-${pseudo}`,
      width: W,
      node: ringRoom(textArea(textAreaStatus("error", "Too long"))),
      state: { pseudo, target: "Prompt" },
    },
  ]),
  ...(["sm", "md", "lg"] as const).map((size) => ({
    id: `toggle-button-group-size-${size}`,
    width: W,
    node: ringRoom(toggleGroup({ size })),
  })),
  {
    id: "toggle-button-group-none",
    width: W,
    node: ringRoom(toggleGroup({ props: { value: [] } })),
  },
  {
    id: "toggle-button-group-multiple",
    width: W,
    node: ringRoom(
      toggleGroup({ props: { value: ["move", "link"], multiple: true } }),
    ),
  },
  {
    id: "toggle-button-group-disabled",
    width: W,
    node: ringRoom(toggleGroup({ props: { disabled: true } })),
  },
  {
    id: "toggle-button-group-item-disabled",
    width: W,
    node: ringRoom(
      toggleGroup({
        items: [MODES[0], MODES[1], { ...MODES[2], disabled: true }],
      }),
    ),
  },
  {
    id: "toggle-button-group-vertical",
    width: W,
    node: ringRoom(toggleGroup({ props: { orientation: "vertical" } })),
  },
  ...STATES.map((pseudo) => ({
    // Focus lands on the pressed toggle, the group's one tab stop; a pointer
    // presses one that is not pressed.
    id: `toggle-button-group-${pseudo}`,
    width: W,
    node: ringRoom(toggleGroup()),
    state: { pseudo, target: pseudo === "focus-visible" ? "Move" : "Copy" },
  })),
  { id: "popover-closed", width: W, node: popover() },
  { id: "popover-open", width: W, node: popover(), state: OPEN_POPOVER },
  {
    id: "popover-width-240",
    width: W,
    node: popover({ width: 240 }),
    state: OPEN_POPOVER,
  },
  {
    id: "popover-padding-6",
    width: W,
    node: popover({ padding: 6 }),
    state: OPEN_POPOVER,
  },
  {
    id: "popover-long",
    width: W,
    node: popover({ content: LONG_TOOLTIP, width: 280 }),
    state: OPEN_POPOVER,
  },
  ...APP_SHELL_VARIANTS.map((variant) => ({
    id: `app-shell-${variant}`,
    width: SHELL_W,
    node: appShell({ variant }),
  })),
  ...APP_SHELL_VARIANTS.map((variant) => ({
    id: `app-shell-banner-${variant}`,
    width: SHELL_W,
    node: appShell({
      variant,
      banner: text("Maintenance tonight at nine", { color: "secondary" }),
    }),
  })),
  {
    id: "app-shell-auto",
    width: SHELL_W,
    node: appShell({ height: "auto" }),
  },
  {
    id: "app-shell-content-padding-0",
    width: SHELL_W,
    node: appShell({ contentPadding: 0 }),
  },
  {
    id: "app-shell-no-top-nav",
    width: SHELL_W,
    node: appShell({ topNav: undefined }),
  },
  ...TAB_LIST_SIZES.map((size) => ({
    id: `tab-list-${size}`,
    width: W,
    node: tabList({ size }),
  })),
  {
    id: "tab-list-fill",
    width: W,
    node: tabList({ layout: "fill" }),
  },
  {
    id: "tab-list-divider",
    width: W,
    node: tabList({ hasDivider: true }),
  },
  {
    id: "tab-list-icons",
    width: W,
    node: tabList(
      {},
      { value: "left", label: "A", icon: Folder },
      { value: "right", label: "Explore", icon: Compass, isLabelHidden: true },
    ),
  },
  {
    // A strip narrower than its tabs scrolls; the selected tab starts it.
    id: "tab-list-overflow",
    width: 160,
    node: tabList(
      {},
      { value: "left", label: "A · alicia-orig-002" },
      { value: "right", label: "B · clogs-001" },
    ),
    expectedDiff: {
      reason:
        "Astryx fades the strip's end and draws a scroll button over it, measured in React; the port leaves out both",
    },
  },
  ...STATES.map((pseudo) => ({
    // Focus lands on the selected tab, the strip's one tab stop; a pointer
    // presses one that is not selected.
    id: `tab-list-${pseudo}`,
    width: W,
    node: ringRoom(tabList()),
    state: {
      pseudo,
      target: pseudo === "focus-visible" ? "A · stash" : "B · review",
    },
    ...(pseudo === "focus-visible" && {
      expectedDiff: {
        reason:
          "Astryx shows its arrow-key hint popover on first keyboard focus; the kit's Tabs has no hint, and the port takes the kit's behavior as it is",
      },
    }),
  })),
  {
    id: "dropdown-menu",
    width: 400,
    node: dropdownMenu(),
    state: MENU_OPEN,
    expectedDiff: MENU_HIGHLIGHT,
  },
  {
    id: "dropdown-menu-radio",
    width: 400,
    node: dropdownMenu({ items: ROOTS }),
    state: MENU_OPEN,
    expectedDiff: MENU_HIGHLIGHT,
  },
  {
    id: "dropdown-menu-width",
    width: 400,
    node: dropdownMenu({ menuWidth: 280 }),
    state: MENU_OPEN,
    expectedDiff: MENU_HIGHLIGHT,
  },
  ...SELECTOR_SIZES.map((size) => ({
    id: `context-menu-${size}`,
    width: 400,
    node: contextMenu({ size }),
    state: {
      pseudo: "focus-visible" as const,
      target: "Folder",
      opensPopover: true,
      rightClick: true,
    },
    expectedDiff: {
      reason:
        "The kit places a menu opened at the pointer 2px after it and 5px above it (its `alignOffset` and `sideOffset`), so the first row sits under the pointer, and highlights no row until the pointer moves; Astryx puts the corner at the pointer and highlights the row under it. Shifted by (2, -6) the rows below the first match pixel for pixel",
    },
  })),
  { id: "context-menu-closed", width: W, node: contextMenu() },
  { id: "toolbar-start", width: 400, node: toolbar() },
  {
    id: "toolbar-start-end",
    width: 400,
    node: toolbar({ end: ["Send"] }),
  },
  {
    id: "toolbar-three-lanes",
    width: 400,
    node: toolbar({ center: ["Edit"], end: ["Send"] }),
  },
  {
    id: "toolbar-end-only",
    width: 400,
    node: toolbar({ start: undefined, end: ["Send"] }),
  },
  ...([0, 2, 4] as const).map((gap) => ({
    id: `toolbar-gap-${String(gap)}`,
    width: 400,
    node: toolbar({ gap }),
  })),
  ...(["section", "muted"] as const).map((variant) => ({
    id: `toolbar-variant-${variant}`,
    width: 400,
    node: toolbar({ variant, dividers: ["top", "bottom"] }),
  })),
  { id: "collapsible-open", width: W, node: collapsible() },
  {
    id: "collapsible-closed",
    width: W,
    node: collapsible({ isOpen: false }),
  },
  {
    id: "collapsible-start",
    width: W,
    node: collapsible({ chevronPosition: "start" }),
  },
  {
    id: "collapsible-start-closed",
    width: W,
    node: collapsible({ chevronPosition: "start", isOpen: false }),
  },
  {
    id: "collapsible-disabled",
    width: W,
    node: collapsible({ isOpen: false, isDisabled: true }),
  },
  {
    id: "collapsible-focus-visible",
    width: W,
    node: ringRoom(collapsible({ isOpen: false })),
    state: { pseudo: "focus-visible", target: "Folders" },
  },
];

/** Every case: each `components/<Name>/cases.ts`'s `cases`. */
export const CASES: readonly Case[] = [
  ...LEGACY_CASES,
  ...Object.values(modules).flatMap(({ cases }) => cases),
];
