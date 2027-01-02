/**
 * Holds each port's prop names and value sets to the ones
 * `vp run astryx component <Name>` prints for the installed Astryx.
 * The test writes those props as type assertions over the ports' `*Props`,
 * or an interactive port's `*LookProps`, whose behavior props are the kit's,
 * and type-checks them, so it reads the real types. Rerun it after an Astryx
 * upgrade: a prop Astryx adds, drops or retypes fails here until the port
 * follows or `LEFT_OUT` names it.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { assert, beforeAll, describe, it } from "@effect/vitest";

import { recordFolders } from "#test/inputs.ts";

import type { OmittedProps } from "./internal.ts";

const ROOT = path.join(import.meta.dirname, "..");
const CLI = path.join(
  ROOT,
  "node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs",
);
const CHECK_DIR = path.join(ROOT, "node_modules/.tmp/astryx-effect-props");

const modules: Readonly<Record<string, Readonly<Record<string, unknown>>>> =
  import.meta.glob(["./*.ts", "!./*.test.ts"], { eager: true });

const toolbarDimensions = [
  "width",
  "height",
  "padding",
  "paddingBlock",
  "paddingInline",
  "paddingBlockStart",
  "paddingBlockEnd",
  "paddingInlineStart",
  "paddingInlineEnd",
] as const;

const PRESENTATIONS = "'auto' | 'popover' | 'sheet'";

/**
 * Each port, its file, its props' type arguments (every tag its `as` takes,
 * or any message), props the port takes that the CLI leaves unlisted, and
 * props whose value set the port narrows, with the values it keeps.
 */
const PORTS = [
  { name: "Stack", file: "Stack.ts", args: "StackElement" },
  { name: "HStack", file: "HStack.ts", args: "StackElement" },
  { name: "VStack", file: "VStack.ts", args: "StackElement" },
  { name: "Text", file: "Text.ts", unlisted: ["key"], args: "TextElement" },
  { name: "Heading", file: "Heading.ts", unlisted: ["key"] },
  { name: "Center", file: "Center.ts" },
  { name: "AspectRatio", file: "AspectRatio.ts" },
  { name: "Overlay", file: "Overlay.ts", args: "unknown" },
  {
    name: "Carousel",
    file: "Carousel.ts",
    lookProps: "CarouselLookProps",
    args: "never",
    unlisted: ["key", "data-testid"],
  },
  {
    name: "ScrollableArea",
    file: "ScrollableArea.ts",
    lookProps: "ScrollableAreaLookProps",
  },
  { name: "Thumbnail", file: "Thumbnail.ts", lookProps: "ThumbnailLookProps" },
  { name: "Grid", file: "Grid.ts" },
  { name: "GridSpan", file: "GridSpan.ts" },
  { name: "Link", file: "Link.ts", unlisted: ["xstyle"] },
  { name: "Section", file: "Section.ts" },
  {
    name: "StatusDot",
    file: "StatusDot.ts",
    lookProps: "StatusDotLookProps",
    args: "unknown",
  },
  { name: "Kbd", file: "Kbd.ts", lookProps: "KbdLookProps" },
  { name: "Code", file: "Code.ts" },
  { name: "Blockquote", file: "Blockquote.ts", args: "unknown" },
  {
    name: "ButtonGroup",
    file: "ButtonGroup.ts",
    lookProps: "ButtonGroupLookProps",
  },
  {
    name: "OverflowList",
    file: "OverflowList.ts",
    lookProps: "OverflowListLookProps",
    args: "unknown",
    unlisted: ["keepsUsedItems"],
  },
  {
    name: "Item",
    file: "Item.ts",
    lookProps: "SwipedItemLookProps",
    args: "unknown, 'div' | 'li' | 'span'",
  },
  { name: "Outline", file: "Outline.ts", lookProps: "OutlineLookProps" },
  { name: "Stepper", file: "Stepper.ts", lookProps: "StepperLookProps" },
  {
    name: "Step",
    file: "Stepper.ts",
    lookProps: "Step",
    args: "unknown",
    // Astryx's `xstyle` is in `BaseProps`, which the CLI leaves out.
    unlisted: ["key", "xstyle"],
  },
  { name: "EmptyState", file: "EmptyState.ts", args: "unknown" },
  { name: "List", file: "List.ts", args: "unknown", unlisted: ["key"] },
  {
    name: "TreeList",
    file: "TreeList.ts",
    lookProps: "TreeListLookProps",
    args: "unknown",
    unlisted: ["aria-label", "xstyle"],
  },
  {
    name: "Table",
    file: "Table.ts",
    args: "unknown, Record<string, unknown>",
    unlisted: [
      "key",
      "aria-label",
      "aria-labelledby",
      "sortable",
      "filtering",
      "selection",
      "groupedRows",
      "tree",
      "rowExpansion",
      "rowIndex",
      "rowStatus",
      "stickyColumns",
      "rowPress",
      "getRowXstyle",
      "getRowRef",
      "getContextMenuActions",
      "columnResize",
      "columnSettings",
      "pagination",
      "infiniteScroll",
    ],
  },
  {
    name: "ListItem",
    file: "ListItem.ts",
    lookProps: "SwipedListItemLookProps",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  {
    name: "Markdown",
    file: "Markdown.ts",
    args: "unknown",
    unlisted: ["key", "islands", "inlineIslands"],
  },
  {
    name: "MetadataList",
    file: "MetadataList.ts",
    unlisted: ["key"],
    args: "unknown",
  },
  {
    name: "MetadataListItem",
    file: "MetadataListItem.ts",
    args: "unknown",
  },
  {
    name: "SegmentedControl",
    file: "SegmentedControl.ts",
    lookProps: "SegmentedControlLookProps",
  },
  // Card takes Astryx's `BaseProps` `xstyle`, which its CLI page omits.
  { name: "Card", file: "Card.ts", unlisted: ["xstyle"] },
  { name: "Breadcrumbs", file: "Breadcrumbs.ts", args: "unknown" },
  {
    name: "Calendar",
    file: "Calendar.ts",
    lookProps: "CalendarAstryxProps",
    // Astryx's `xstyle` is in `BaseProps`, which the CLI leaves out.
    unlisted: ["xstyle"],
  },
  {
    name: "BreadcrumbItem",
    file: "BreadcrumbItem.ts",
    args: "unknown",
    // Astryx's `onClick` is the kit Button's `onPress`, and `element` the
    // caller's button.
    unlisted: ["onPress", "element"],
  },
  {
    name: "ClickableCard",
    file: "ClickableCard.ts",
    lookProps: "ClickableCardLookProps",
  },
  {
    name: "SelectableCardGroup",
    file: "SelectableCardGroup.ts",
    lookProps: "SelectableCardGroupLookProps",
  },
  {
    name: "SelectableCard",
    file: "SelectableCard.ts",
    lookProps: "SelectableCardLookProps",
    args: "unknown",
  },
  {
    name: "SegmentedControlItem",
    file: "SegmentedControl.ts",
    lookProps: "SegmentedControlItemLookProps",
    args: "unknown",
  },
  {
    name: "Button",
    file: "Button.ts",
    lookProps: "ButtonAllLookProps",
    args: "unknown",
    unlisted: ["xstyle", "hasTruncateTooltip", "key"],
  },
  {
    name: "IconButton",
    file: "IconButton.ts",
    lookProps: "IconButtonAllLookProps",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  { name: "Spinner", file: "Spinner.ts", unlisted: ["aria-label"] },
  {
    name: "VisuallyHidden",
    file: "VisuallyHidden.ts",
    args: "VisuallyHiddenElement",
  },
  {
    name: "NavIcon",
    file: "NavIcon.ts",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  { name: "Badge", file: "Badge.ts", args: "unknown", unlisted: ["xstyle"] },
  {
    name: "Avatar",
    file: "Avatar.ts",
    lookProps: "AvatarLookProps",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  {
    name: "AvatarStatusDot",
    file: "AvatarStatusDot.ts",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  { name: "AvatarGroup", file: "AvatarGroup.ts" },
  {
    name: "AvatarGroupOverflow",
    file: "AvatarGroup.ts",
    lookProps: "AvatarGroupOverflowLookProps",
    args: "unknown",
  },
  {
    name: "Token",
    file: "Token.ts",
    lookProps: "TokenLookProps",
    args: "unknown",
    unlisted: ["name"],
  },
  { name: "Divider", file: "Divider.ts", args: "unknown" },
  {
    name: "ProgressBar",
    file: "ProgressBar.ts",
    lookProps: "ProgressBarLookProps",
  },
  // Copy's message and status are the caller's, where Astryx keeps them.
  {
    name: "CodeBlock",
    file: "CodeBlock.ts",
    args: "unknown",
    unlisted: ["onCopyPress", "copyStatus", "copyAnnouncementKey", "key"],
  },
  {
    name: "Citation",
    file: "Citation.ts",
    args: "unknown",
    unlisted: ["xstyle", "data-testid"],
  },
  {
    name: "CommentPin",
    file: "CommentPin.ts",
    lookProps: "CommentPinLookProps",
  },
  { name: "Timer", file: "Timer.ts", unlisted: ["key"] },
  { name: "CodeDiff", file: "CodeDiff.ts", args: "unknown", unlisted: ["key"] },
  { name: "Icon", file: "Icon.ts" },
  // Astryx's `xstyle` is in `BaseProps`, which most chat pages leave out.
  {
    name: "ChatMessageList",
    file: "ChatMessageList.ts",
    args: "unknown",
    unlisted: ["key", "label", "older", "xstyle"],
  },
  {
    name: "ChatLayout",
    file: "ChatLayout.ts",
    args: "unknown",
    unlisted: [
      "key",
      "conversationId",
      "messagesRef",
      "scrollContainer",
      "xstyle",
    ],
  },
  {
    name: "ChatLayoutScrollButton",
    file: "ChatLayoutScrollButton.ts",
    args: "unknown",
    unlisted: ["element", "onPress", "xstyle"],
  },
  {
    name: "ChatMessage",
    file: "ChatMessage.ts",
    args: "unknown",
    unlisted: ["messageId", "xstyle"],
  },
  {
    name: "ChatMessageBubble",
    file: "ChatMessageBubble.ts",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  {
    name: "ChatMessageMetadata",
    file: "ChatMessageMetadata.ts",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  {
    name: "ChatSystemMessage",
    file: "ChatSystemMessage.ts",
    args: "unknown",
    unlisted: ["messageId"],
  },
  // `renderToken` is the `render` of Astryx's custom token.
  {
    name: "ChatTokenizedText",
    file: "ChatTokenizedText.ts",
    args: "unknown",
    unlisted: ["renderToken"],
  },
  {
    name: "ChatToolCalls",
    file: "ChatToolCalls.ts",
    args: "unknown",
    unlisted: ["key"],
  },
  // Its text box's own options.
  {
    name: "ChatComposer",
    file: "ChatComposer.ts",
    lookProps: "ChatComposerLookProps",
    args: "unknown",
    unlisted: [
      "label",
      "maxRows",
      "enterKeyHint",
      "renderSuggestion",
      "renderTokenCard",
      "xstyle",
    ],
  },
  // `renderSuggestion` and `renderTokenCard` are the `render` of Astryx's
  // items and tokens.
  {
    name: "ChatComposerInput",
    file: "ChatComposerInput.ts",
    lookProps: "ChatComposerInputLookProps",
    args: "unknown",
    unlisted: ["renderSuggestion", "renderTokenCard", "xstyle"],
  },
  {
    name: "ChatComposerDrawer",
    file: "ChatComposerDrawer.ts",
    args: "unknown",
    unlisted: ["key", "xstyle"],
  },
  {
    name: "ChatSendButton",
    file: "ChatSendButton.ts",
    lookProps: "ChatSendButtonLookProps",
    args: "unknown",
  },
  {
    name: "ChatDictationButton",
    file: "ChatDictationButton.ts",
    lookProps: "ChatDictationButtonLookProps",
  },
  {
    name: "Theme",
    file: "Theme.ts",
    unlisted: ["key", "view"],
    args: "unknown",
  },
  {
    name: "MediaTheme",
    file: "MediaTheme.ts",
    unlisted: ["key", "view"],
    args: "unknown",
  },
  {
    name: "LayerProvider",
    file: "LayerProvider.ts",
    unlisted: ["key", "view"],
    args: "unknown",
  },
  {
    name: "SyntaxTheme",
    file: "SyntaxTheme.ts",
    unlisted: ["key", "view"],
    args: "unknown",
  },
  {
    name: "Banner",
    file: "Banner.ts",
    args: "unknown",
    unlisted: ["role", "aria-label", "key"],
  },
  {
    name: "TopNavItem",
    file: "TopNavItem.ts",
    args: "unknown",
    // Astryx's item reads its TopNav's render mode from context.
    unlisted: ["xstyle", "renderMode", "onPress"],
  },
  {
    name: "TopNav",
    file: "TopNav.ts",
    args: "unknown",
    // Astryx's TopNav reads its render mode from its AppShell's context, and
    // its mega menus find it in the page.
    unlisted: ["renderMode", "id"],
  },
  // Astryx's `logoLabel`, which its CLI page leaves out.
  {
    name: "TopNavHeading",
    file: "TopNavHeading.ts",
    args: "unknown",
    unlisted: ["logoLabel"],
  },
  {
    name: "TextInput",
    file: "TextInput.ts",
    lookProps: "TextInputLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  {
    name: "FileInput",
    file: "FileInput.ts",
    lookProps: "FileInputLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  {
    name: "CheckboxInput",
    file: "CheckboxInput.ts",
    lookProps: "CheckboxInputLookProps",
    args: "unknown",
    unlisted: ["xstyle", "formLayout"],
  },
  {
    name: "CheckboxList",
    file: "CheckboxList.ts",
    lookProps: "CheckboxListLookProps",
    unlisted: ["formLayout"],
  },
  {
    name: "CheckboxListItem",
    file: "CheckboxList.ts",
    lookProps: "CheckboxListItemLookProps",
    args: "unknown",
  },
  {
    name: "RadioList",
    file: "RadioList.ts",
    lookProps: "RadioListLookProps",
    unlisted: ["formLayout"],
    // Astryx prints `data-testid`, which the check cannot list.
  },
  {
    name: "RadioListItem",
    file: "RadioList.ts",
    lookProps: "RadioListItemLookProps",
    args: "unknown",
  },
  {
    name: "TextArea",
    file: "TextArea.ts",
    lookProps: "TextAreaLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  // `element` takes the caller's `h.div` for the popup, where Astryx takes
  // DOM props.
  {
    name: "Dialog",
    file: "Dialog.ts",
    lookProps: "DialogLookProps",
    args: "unknown",
    unlisted: ["xstyle", "element"],
  },
  // `hasClose` draws the kit's `close` part, where Astryx draws a close
  // button for `onOpenChange`.
  {
    name: "DialogHeader",
    file: "Dialog.ts",
    args: "unknown",
    unlisted: ["hasClose"],
  },
  { name: "Tooltip", file: "Tooltip.ts", lookProps: "TooltipLookProps" },
  {
    name: "Lightbox",
    file: "Lightbox.ts",
    lookProps: "LightboxLookProps",
    args: "unknown",
  },
  {
    name: "Selector",
    file: "Selector.ts",
    lookProps: "SelectorLookProps",
    args: "unknown",
    unlisted: ["formLayout", "nativePicker"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: {
      presentation: PRESENTATIONS,
      statusVariant: "'attached' | 'detached'",
    },
  },
  {
    name: "SelectorOption",
    file: "Selector.ts",
    lookProps: "SelectorOptionProps",
    args: "unknown",
  },
  {
    name: "Typeahead",
    file: "Typeahead.ts",
    lookProps: "TypeaheadLookProps",
    args: "unknown",
    unlisted: ["formLayout", "openingQuery"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  // `placeholder` is a prop of Astryx's `CommandPaletteInput`.
  {
    name: "CommandPalette",
    file: "CommandPalette.ts",
    lookProps: "CommandPaletteLookProps",
    args: "unknown",
    unlisted: ["placeholder"],
  },
  // `element` takes the caller's `h.div` for the menu, where Astryx takes
  // DOM props.
  {
    name: "DropdownMenu",
    file: "DropdownMenu.ts",
    lookProps: "DropdownMenuLookProps",
    args: "unknown",
    unlisted: ["element", "filterField", "footerItems"],
    narrowed: { presentation: PRESENTATIONS },
  },
  // A row names its kit item by `value`, which holds the label and state.
  {
    name: "DropdownMenuItem",
    file: "menuRows.ts",
    lookProps: "DropdownMenuItemData",
    args: "unknown",
    unlisted: ["value"],
  },
  {
    name: "DropdownMenuCheckboxItem",
    file: "menuRows.ts",
    lookProps: "DropdownMenuCheckboxItemData",
    args: "unknown",
    unlisted: ["type", "xstyle"],
  },
  {
    name: "DropdownMenuGroup",
    file: "menuRows.ts",
    lookProps: "DropdownMenuGroupData",
    args: "unknown",
    unlisted: ["type", "items"],
  },
  // `items` is the rows, Astryx's `children`; `props` and `onEmit` the kit's.
  {
    name: "DropdownMenuSubMenu",
    file: "menuRows.ts",
    lookProps: "DropdownMenuSubMenuData",
    narrowed: { presentation: PRESENTATIONS },
    args: "unknown",
    unlisted: [
      "type",
      "value",
      "items",
      "props",
      "onEmit",
      "filterField",
      "footerItems",
    ],
  },
  // `element` takes the caller's `h.div` for the area, where Astryx takes
  // DOM props.
  {
    name: "ContextMenu",
    file: "ContextMenu.ts",
    lookProps: "ContextMenuLookProps",
    narrowed: { presentation: PRESENTATIONS },
    args: "unknown",
    unlisted: ["element", "menuMaxHeight"],
  },
  {
    name: "Toolbar",
    file: "Toolbar.ts",
    lookProps: "ToolbarLookProps",
    unlisted: toolbarDimensions,
    args: "unknown",
  },
  // `selectedKeys` and `onClearSelection` are Astryx's `selection`.
  {
    name: "TableSelectionToolbar",
    file: "TableSelectionToolbar.ts",
    lookProps: "TableSelectionToolbarLookProps",
    args: "unknown",
    unlisted: ["selectedKeys", "onClearSelection", ...toolbarDimensions],
  },
  {
    name: "Collapsible",
    file: "Collapsible.ts",
    lookProps: "CollapsibleLookProps",
    args: "unknown",
  },
  {
    name: "CollapsibleGroup",
    file: "CollapsibleGroup.ts",
    lookProps: "CollapsibleGroupLookProps",
  },
  {
    name: "ToggleButtonGroup",
    file: "ToggleButtonGroup.ts",
    lookProps: "ToggleButtonGroupLookProps",
  },
  // ToggleButton takes Astryx's `BaseProps` `xstyle`, which its CLI page omits.
  {
    name: "ToggleButton",
    file: "ToggleButton.ts",
    lookProps: "ToggleButtonLookProps",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  {
    name: "Popover",
    file: "Popover.ts",
    lookProps: "PopoverLookProps",
    args: "unknown",
    narrowed: { presentation: PRESENTATIONS },
  },
  {
    name: "HoverCard",
    file: "HoverCard.ts",
    lookProps: "HoverCardLookProps",
    args: "unknown",
  },
  {
    name: "Layout",
    file: "Layout.ts",
    args: "unknown",
    unlisted: ["xstyle"],
  },
  { name: "LayoutHeader", file: "Layout.ts", unlisted: ["xstyle"] },
  { name: "LayoutContent", file: "Layout.ts", unlisted: ["xstyle"] },
  { name: "LayoutFooter", file: "Layout.ts", unlisted: ["xstyle"] },
  { name: "LayoutPanel", file: "Layout.ts", unlisted: ["xstyle"] },
  {
    name: "ResizeHandle",
    file: "ResizeHandle.ts",
    lookProps: "ResizeHandleLookProps",
    args: "unknown",
    unlisted: ["aria-controls"],
  },
  { name: "AppShell", file: "AppShell.ts", args: "unknown" },
  {
    name: "MobileNav",
    file: "MobileNav.ts",
    args: "unknown",
    lookProps: "MobileNavLookProps",
    narrowed: { side: "'start' | 'end'" },
    unlisted: ["data-testid"],
  },
  {
    name: "MobileNavToggle",
    file: "MobileNavToggle.ts",
    args: "unknown",
    unlisted: ["trigger", "xstyle", "data-testid"],
  },
  {
    name: "SideNav",
    file: "SideNav.ts",
    args: "unknown",
    // Astryx's side nav reads the piece to draw from its AppShell's context.
    unlisted: ["renderMode"],
  },
  {
    name: "SideNavItem",
    file: "SideNavItem.ts",
    args: "unknown",
    // Astryx's rows read the collapsed state from its SideNav's context, and
    // React names each row by its `key`.
    unlisted: ["xstyle", "isNavCollapsed", "key"],
  },
  { name: "SideNavSection", file: "SideNavSection.ts", args: "unknown" },
  {
    name: "SideNavHeading",
    file: "SideNavHeading.ts",
    args: "unknown",
    // Astryx's heading reads the collapsed state from its SideNav's context.
    // React names each heading by its `key`.
    unlisted: ["xstyle", "isNavCollapsed", "key"],
  },
  // The rows are data, `items`, which the kit's menu draws.
  {
    name: "NavHeadingMenu",
    file: "NavHeadingMenu.ts",
    unlisted: ["items", "closeDelay", "closeOnClick"],
  },
  {
    name: "NavHeadingMenuItem",
    file: "NavHeadingMenu.ts",
    unlisted: ["onPress"],
  },
  {
    name: "Slider",
    file: "Slider.ts",
    lookProps: "SliderLookProps",
    unlisted: ["formLayout"],
  },
  {
    name: "DateInput",
    file: "DateInput.ts",
    lookProps: "DateInputLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: {
      presentation: PRESENTATIONS,
      statusVariant: "'attached' | 'detached'",
    },
  },
  {
    name: "DateRangeInput",
    file: "DateRangeInput.ts",
    lookProps: "DateRangeInputLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: {
      presentation: PRESENTATIONS,
      statusVariant: "'attached' | 'detached'",
    },
  },
  {
    name: "TimeInput",
    file: "TimeInput.ts",
    lookProps: "TimeInputLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: {
      presentation: PRESENTATIONS,
      statusVariant: "'attached' | 'detached'",
    },
  },
  {
    name: "DateTimeInput",
    file: "DateTimeInput.ts",
    lookProps: "DateTimeInputLookProps",
    unlisted: ["formLayout"],
    narrowed: { presentation: PRESENTATIONS },
  },
  {
    name: "NumberInput",
    file: "NumberInput.ts",
    lookProps: "NumberInputLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  {
    name: "TabList",
    file: "TabList.ts",
    lookProps: "TabListLookProps",
    unlisted: ["aria-label"],
  },
  // Switch takes Astryx's `BaseProps` `xstyle`, which its CLI page omits.
  {
    name: "Switch",
    file: "Switch.ts",
    lookProps: "SwitchLookProps",
    unlisted: ["xstyle", "formLayout"],
  },
  {
    name: "Tab",
    file: "TabList.ts",
    lookProps: "TabLookProps",
    args: "unknown",
  },
  {
    name: "TabMenu",
    file: "TabMenu.ts",
    lookProps: "TabMenuLookProps",
    unlisted: ["xstyle"],
  },
  {
    name: "TopNavMenu",
    file: "TopNavMenu.ts",
    lookProps: "TopNavMenuLookProps",
    unlisted: ["xstyle"],
  },
  {
    name: "TopNavMegaMenu",
    file: "TopNavMegaMenu.ts",
    lookProps: "TopNavMegaMenuLookProps",
    args: "unknown",
    // Astryx's menu reads its TopNav's render mode from context.
    unlisted: ["xstyle", "renderMode"],
  },
  {
    name: "TopNavMegaMenuItem",
    file: "TopNavMegaMenuItem.ts",
    args: "unknown",
    // Astryx's item reads its panel from context.
    unlisted: ["xstyle", "panel", "onPress"],
  },
  {
    name: "TopNavMegaMenuFeaturedCard",
    file: "TopNavMegaMenuFeaturedCard.ts",
    args: "unknown",
    unlisted: ["xstyle", "panel", "onLinkPress"],
  },
  { name: "Toast", file: "Toast.ts", args: "unknown" },
  {
    name: "Pagination",
    file: "Pagination.ts",
    args: "unknown",
    unlisted: ["isAnnounced"],
  },
  {
    name: "Skeleton",
    file: "Skeleton.ts",
    unlisted: ["aria-hidden", "xstyle"],
  },
  // `now` is the instant a relative format counts from, which Astryx reads
  // from the clock.
  { name: "Timestamp", file: "Timestamp.ts", unlisted: ["now"] },
  {
    name: "MoreMenu",
    file: "MoreMenu.ts",
    lookProps: "MoreMenuLookProps",
    narrowed: { presentation: PRESENTATIONS },
    args: "unknown",
    // The caller's `h.button`, where Astryx takes DOM props.
    unlisted: ["triggerElement"],
  },
  { name: "FormLayout", file: "FormLayout.ts" },
  {
    name: "Field",
    file: "Field.ts",
    lookProps: "FieldLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  // FieldStatus takes Astryx's `BaseProps` `xstyle`, which its CLI page omits.
  { name: "FieldStatus", file: "FieldStatus.ts", unlisted: ["xstyle"] },
  {
    name: "InputGroup",
    file: "InputGroup.ts",
    lookProps: "InputGroupLookProps",
    unlisted: ["formLayout"],
  },
  {
    name: "InputGroupText",
    file: "InputGroup.ts",
    lookProps: "InputGroupTextProps",
    args: "unknown",
  },
  {
    name: "MultiSelector",
    file: "MultiSelector.ts",
    lookProps: "MultiSelectorLookProps",
    unlisted: ["formLayout"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: {
      presentation: PRESENTATIONS,
      statusVariant: "'attached' | 'detached'",
    },
  },
  {
    name: "ComplexSelector",
    file: "ComplexSelector.ts",
    lookProps: "ComplexSelectorLookProps",
    args: "unknown",
    // `content` is Astryx's `children`.
    unlisted: ["formLayout", "content"],
    // Astryx's `tooltip`, left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  {
    name: "ListInput",
    file: "ListInput.ts",
    lookProps: "ListInputLookProps",
    args: "unknown, unknown",
    unlisted: ["handlePlacement", "handleRevealBehavior"],
  },
  {
    name: "TransferList",
    file: "TransferList.ts",
    lookProps: "TransferListLookProps",
    args: "unknown",
    unlisted: ["handlePlacement", "handleRevealBehavior", "announce"],
  },
  {
    name: "TransferListSelector",
    file: "TransferListSelector.ts",
    lookProps: "TransferListSelectorLookProps",
    args: "unknown",
    unlisted: [
      "formLayout",
      "handlePlacement",
      "handleRevealBehavior",
      "announce",
    ],
    // Astryx's `tooltip`, left out on purpose (#146).
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  { name: "InfoTip", file: "InfoTip.ts", lookProps: "InfoTipLookProps" },
  {
    name: "Drawer",
    file: "Drawer.ts",
    lookProps: "DrawerLookProps",
    unlisted: ["xstyle"],
  },
  {
    name: "BottomSheet",
    file: "BottomSheet.ts",
    lookProps: "BottomSheetLookProps",
    unlisted: ["role", "xstyle"],
  },
  // `hasClose` draws the kit's `close` part, where Astryx draws a close
  // button for `onOpenChange`.
  {
    name: "DrawerHeader",
    file: "Drawer.ts",
    args: "unknown",
    unlisted: ["hasClose"],
  },
  {
    name: "Tokenizer",
    file: "Tokenizer.ts",
    lookProps: "TokenizerLookProps",
    args: "unknown",
    unlisted: ["formLayout", "openingQuery"],
    // Astryx's `tooltip` hides the status message behind hover and focus;
    // left out on purpose (#146).
    narrowed: {
      presentation: PRESENTATIONS,
      statusVariant: "'attached' | 'detached'",
    },
  },
  {
    name: "PowerSearch",
    file: "PowerSearch.ts",
    lookProps: "PowerSearchLookProps",
    args: "unknown",
    narrowed: { statusVariant: "'attached' | 'detached'" },
  },
  {
    name: "PowerSearchToken",
    file: "PowerSearchToken.ts",
    args: "unknown",
    unlisted: ["size", "now", "onPress", "pressElement", "removeElement"],
  },
  {
    name: "PowerSearchFilterEditor",
    file: "PowerSearchFilterEditor.ts",
    lookProps: "PowerSearchEditorProps",
    args: "unknown",
    unlisted: ["maxOperatorMenuItems", "openingQuery", "onSearch"],
  },
] as const;

const LITERALS =
  /^(?:'[^']*'|-?\d+(?:\.\d+)?)(?: \| (?:'[^']*'|-?\d+(?:\.\d+)?))*$/u;

const narrowed = (port: (typeof PORTS)[number], prop: string) =>
  "narrowed" in port
    ? (port.narrowed as Readonly<Record<string, string>>)[prop]
    : undefined;

type Port = (typeof PORTS)[number];

const MAX_NAMES = 100;

/**
 * What `vp run astryx component <Name>` prints for each port Astryx knows. The
 * batches are even, since the CLI prints a lone name's page with no `selector:`.
 */
const printPages = () => {
  const names = PORTS.map(({ name }) => name);
  const size = Math.ceil(names.length / Math.ceil(names.length / MAX_NAMES));
  const pages = new Map<string, string>();
  for (let start = 0; start < names.length; start += size) {
    // It exits 1 when it doesn't know a name, and still prints the others.
    const { error, stdout, stderr } = spawnSync(
      "node",
      [CLI, "component", ...names.slice(start, start + size)],
      { encoding: "utf8", maxBuffer: Number.POSITIVE_INFINITY },
    );
    if (error !== undefined) throw error;
    const [, ...parts] = stdout.split(/^selector: (?<name>.+)$/mu);
    if (parts.length === 0)
      throw new Error(`Astryx printed no page: ${stderr}`);
    for (let at = 0; at < parts.length; at += 2) {
      const page = parts[at + 1] ?? "";
      if (/^status: +found$/mu.test(page)) pages.set(parts[at] ?? "", page);
    }
  }
  return pages;
};

let printed: ReadonlyMap<string, string> | undefined;

/** The props Astryx's CLI prints for one component, with their types. */
const astryxProps = (name: string) => {
  printed ??= printPages();
  const page = printed.get(name);
  if (page === undefined) throw new Error(`Astryx has no component ${name}`);
  // A component's props sit under `## Props`, or under `### <Name>` where one
  // page documents several (`Stack` holds `HStack`, `VStack` and `StackItem`).
  const sections = page.split(/^(?<heading>#+ .*)$/mu);
  const heading = sections.includes(`### ${name}`) ? `### ${name}` : "## Props";
  const section = sections[sections.indexOf(heading) + 1] ?? "";
  return [...section.matchAll(/^- `(?<prop>\w+)`: `(?<type>[^`]*)`/gmu)].map(
    ({ groups }) => ({ prop: groups?.prop ?? "", type: groups?.type ?? "" }),
  );
};

const omittedProps = (port: Port): OmittedProps | undefined =>
  modules[`./${port.file}`]?.[`${port.name}OmittedProps`] as
    | OmittedProps
    | undefined;

/**
 * Type aliases that fail to compile where a port's props differ from
 * Astryx's, each named for its port and prop: `<Port>_takes_<prop>` for a
 * prop neither taken nor listed, `<Port>_omits_<prop>` for a listed prop the
 * port takes, and `<Port>Keys` for any other difference in names.
 */
const assertions = (port: Port, omitted: OmittedProps) => {
  const { name } = port;
  const all = astryxProps(name);
  const props = all.filter(({ prop }) => !Object.hasOwn(omitted, prop));
  const keys = [
    ...props.map(({ prop }) => prop),
    ...("unlisted" in port ? port.unlisted : []),
  ]
    .map((prop) => JSON.stringify(prop))
    .join(" | ");
  return [
    `type ${name}Keys = Expect<Equal<keyof ${name}All, ${keys}>>;`,
    ...props.map(
      ({ prop }) =>
        `type ${name}_takes_${prop} = Expect<${JSON.stringify(prop)} extends keyof ${name}All ? true : false>;`,
    ),
    ...Object.keys(omitted).map(
      (prop) =>
        `type ${name}_omits_${prop} = Expect<${JSON.stringify(prop)} extends keyof ${name}All ? false : true>;`,
    ),
    // A type Astryx names (`SizeValue`, `boolean`) is checked by name only;
    // Stack's `as` takes a subset of React's `ElementType`.
    ...props
      .filter(({ type }) => LITERALS.test(type))
      .map(
        ({ prop, type }) =>
          `type ${name}_${prop} = Expect<Equal<NonNullable<${name}All[${JSON.stringify(prop)}]>, ${narrowed(port, prop) ?? type}>>;`,
      ),
  ];
};

describe("astryx-effect props", () => {
  beforeAll(() => {
    recordFolders("src");
  });

  it(
    "list as omitted only props Astryx's CLI prints",
    { timeout: 60_000 },
    () => {
      const stale = PORTS.flatMap((port) => {
        const omitted = omittedProps(port);
        if (omitted === undefined) {
          return [`${port.file} exports no ${port.name}OmittedProps`];
        }
        const props = new Set(astryxProps(port.name).map(({ prop }) => prop));
        return Object.keys(omitted)
          .filter((prop) => !props.has(prop))
          .map(
            (prop) =>
              `${port.name}OmittedProps.${prop}: Astryx has no such prop`,
          );
      });
      assert.strictEqual(stale.join("\n"), "");
    },
  );

  it(
    "match the names and values Astryx's CLI prints",
    { timeout: 60_000 },
    () => {
      const source = [
        `import type { StackElement } from ${JSON.stringify(path.join(ROOT, "src/Stack.ts"))};`,
        `import type { TextElement } from ${JSON.stringify(path.join(ROOT, "src/Text.ts"))};`,
        `import type { VisuallyHiddenElement } from ${JSON.stringify(path.join(ROOT, "src/VisuallyHidden.ts"))};`,
        ...PORTS.flatMap((port) => {
          const props =
            "lookProps" in port ? port.lookProps : `${port.name}Props`;
          return [
            `import type { ${props} } from ${JSON.stringify(path.join(ROOT, "src", port.file))};`,
            `type ${port.name}All = ${props}${"args" in port ? `<${port.args}>` : ""};`,
          ];
        }),
        "type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;",
        "type Expect<T extends true> = T;",
        ...PORTS.flatMap((port) => assertions(port, omittedProps(port) ?? {})),
        "export {};",
      ].join("\n");
      mkdirSync(CHECK_DIR, { recursive: true });
      writeFileSync(path.join(CHECK_DIR, "check.ts"), source);
      writeFileSync(
        path.join(CHECK_DIR, "tsconfig.json"),
        JSON.stringify({
          extends: path.join(ROOT, "tsconfig.json"),
          compilerOptions: { noUnusedLocals: false },
          include: ["check.ts"],
          // The root excludes node_modules, where this check is written.
          exclude: [],
        }),
      );
      let errors = "";
      try {
        execFileSync(
          path.join(ROOT, "node_modules/.bin/tsc"),
          ["-p", path.join(CHECK_DIR, "tsconfig.json")],
          { encoding: "utf8" },
        );
      } catch (error) {
        errors = String((error as { stdout?: unknown }).stdout);
      }
      // The failing lines name the alias: `<Port>_takes_<prop>`,
      // `<Port>_omits_<prop>`, `<Port>_<prop>` or `<Port>Keys`.
      const lines = source.split("\n");
      const failed = [...errors.matchAll(/check\.ts\((?<line>\d+),/gu)].map(
        ({ groups }) => lines[Number(groups?.line) - 1],
      );
      assert.strictEqual(errors, "", failed.join("\n"));
    },
  );
});
