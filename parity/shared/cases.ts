/**
 * The case builders and constants several components' cases share. A
 * component's own live in its folder, `components/<Name>/cases.ts`.
 */
import type {
  StackCrossAlignment,
  StackMainAlignment,
} from "@astryxdesign/core/Stack/stack.stylex";
import * as Schema from "effect/Schema";

import type { ButtonSize, ButtonVariant } from "#astryx-effect/Button.ts";
import type {
  TextInputStatusType,
  TextInputStatusVariant,
} from "#astryx-effect/TextInput.ts";
import type {
  Child,
  ExpectedDiff,
  Node,
  NodeOf,
  PseudoState,
} from "#parity/cases.ts";

/** The width most cases draw in, in pixels. */
export const W = 320;

export const LONG =
  "A long line of text that runs well past the width of its box and gets cut";

export const STATES = [
  "hover",
  "focus-visible",
  "active",
] as const satisfies readonly PseudoState[];

export const text = (
  children: string,
  props: NodeOf<"Text">["props"] = {},
): Node => ({
  component: "Text",
  props,
  children: [children],
});
export const hstack = (
  props: NodeOf<"HStack">["props"],
  ...children: Child[]
): Node => ({
  component: "HStack",
  props,
  children,
});
export const vstack = (
  props: NodeOf<"VStack">["props"],
  ...children: Child[]
): Node => ({
  component: "VStack",
  props,
  children,
});

/** Padded, so a focus ring outside the control falls inside the screenshot. */
export const ringRoom = (child: Node): Node =>
  vstack({ padding: 2, hAlign: "start" }, child);

export const CROSS = [
  "start",
  "center",
  "end",
  "stretch",
] as const satisfies readonly StackCrossAlignment[];
export const MAIN = [
  "start",
  "center",
  "end",
  "between",
  "around",
  "evenly",
] as const satisfies readonly StackMainAlignment[];
export const three = () => [text("One"), text("Two"), text("Three")];
/** Three texts of different heights, so cross-axis alignment shows. */
export const tall = () => [
  text("Tall", { type: "display-2" }),
  text("Body"),
  text("Small", { type: "supporting" }),
];

// Button's and IconButton's.
export const BUTTON_VARIANTS = [
  "primary",
  "secondary",
  "ghost",
  "destructive",
] as const satisfies readonly ButtonVariant[];
export const BUTTON_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly ButtonSize[];
export const STAR = "★";

// The fields': TextInput's, TextArea's and Selector's.
export const TEXT_INPUT_STATUSES = [
  "error",
  "warning",
  "success",
] as const satisfies readonly TextInputStatusType[];
export const TEXT_INPUT_STATUS_VARIANTS = [
  "attached",
  "detached",
] as const satisfies readonly TextInputStatusVariant[];

// Tooltip's and Popover's.
export const LONG_TOOLTIP =
  "Send the selection, or the folder when nothing is selected, and a prompt to ChatGPT, then keep the replies beside the originals";

// The menus': DropdownMenu's and ContextMenu's.
/**
 * One menu row: the kit item's `value`, `label`, `disabled` and `checked`,
 * and the look's `variant` and `endContent`.
 */
export const MenuRow = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  disabled: Schema.optional(Schema.Boolean),
  checked: Schema.optional(Schema.Boolean),
  variant: Schema.optional(Schema.Literals(["default", "destructive"])),
  endContent: Schema.optional(Schema.String),
});
export type MenuRow = typeof MenuRow.Type;
export const MenuGroup = Schema.Union([
  Schema.Struct({ type: Schema.Literal("divider") }),
  Schema.Struct({
    type: Schema.Literal("radio-group"),
    label: Schema.String,
    items: Schema.Array(MenuRow),
  }),
]);
export const MenuOption = Schema.Union([MenuRow, MenuGroup]);
export type MenuOption = typeof MenuOption.Type;

export const ACTIONS = [
  { value: "rename", label: "Rename" },
  { value: "duplicate", label: "Duplicate", endContent: "⌘D" },
  { value: "archive", label: "Archive", disabled: true },
  { type: "divider" },
  { value: "trash", label: "Move to Trash", variant: "destructive" },
] as const satisfies readonly MenuOption[];

export const WHOLE_PIXEL_POPUP = {
  reason:
    "The kit sets a popup's `left` and `top` on whole device pixels; Astryx leaves it at the fraction of a pixel it computes, so the popup's 1px border and text sit up to half a pixel apart",
} as const satisfies ExpectedDiff;

export const TODAY = "2026-01-01";
export const calendarRoom = (child: Node): Node =>
  vstack({ padding: 2, hAlign: "start", minHeight: 420 }, child);
