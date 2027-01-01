// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CommandPalette`: the kit's `Combobox`, drawn `inline`, in
 * `Dialog.ts`'s dialog, with the look of Astryx 0.7.35
 * `CommandPalette/CommandPalette.tsx` and its `Input`, `List`, `Group`,
 * `Item`, `Empty` and `Footer` parts.
 *
 * The behavior is the kit's, as `effect/ui/kit/Dialog` and
 * `effect/ui/kit/Combobox` document it, with `searchCombobox.ts`. The app
 * holds `open`. The port holds the search text, which starts empty each time
 * the palette opens.
 *
 * While an answer is late, the last rows that fit the text can be picked, as in
 * Astryx. Differs: a `value`'s row is marked but not highlighted on opening;
 * the kit highlights an inline list only by key, pointer or typing. Left out:
 * the palette's parts as exports.
 */

import {
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as KitCombobox from "effect/ui/kit/Combobox";
import type * as KitDialog from "effect/ui/kit/Dialog";
import type * as View from "effect/ui/View";

import { Dialog, type DialogParts } from "./Dialog.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName, NamespacedIconName } from "./icons.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Kbd } from "./Kbd.ts";
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from "./Layout.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { type CommandSearch, SearchCombobox } from "./searchCombobox.ts";
import { resultCount, SEARCHING, searchSpinner } from "./Typeahead.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

const COARSE = "@media (pointer: coarse)";
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.35 `CommandPalette/CommandPaletteInput.tsx`.
const inputStyles = stylex.create({
  wrapper: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-4"],
    paddingBlock: spacingVars["--spacing-3"],
    flexShrink: 0,
  },
  icon: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    color: colorVars["--color-text-secondary"],
  },
  end: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
  },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: colorVars["--color-text-primary"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-body-size"],
      [COARSE]: {
        [IOS]: `max(1rem, ${typeScaleVars["--text-body-size"]})`,
      },
    },
    lineHeight: typeScaleVars["--text-body-leading"],
    padding: 0,
    "::placeholder": {
      color: colorVars["--color-text-secondary"],
    },
  },
});

// Copied from Astryx 0.7.35 `CommandPalette/CommandPaletteList.tsx`,
// `CommandPaletteGroup.tsx` and `CommandPaletteEmpty.tsx`.
const listStyles = stylex.create({
  list: {
    overflowY: "auto",
    maxHeight: "100%",
    padding: spacingVars["--spacing-1"],
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    paddingBlock: spacingVars["--spacing-1"],
  },
  heading: {
    paddingInline: spacingVars["--spacing-3"],
    paddingBlock: spacingVars["--spacing-1"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    userSelect: "none",
  },
  empty: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    paddingBlock: spacingVars["--spacing-8"],
    paddingInline: spacingVars["--spacing-4"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    textAlign: "center",
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
});

// Copied from Astryx 0.7.35 `CommandPalette/CommandPaletteItem.tsx`.
const itemStyles = stylex.create({
  item: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    paddingInline: spacingVars["--spacing-3"],
    paddingBlock: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-inner"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textAlign: "start",
    outline: "none",
    userSelect: "none",
  },
  highlighted: {
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  selected: {
    backgroundColor: colorVars["--color-accent-muted"],
  },
  disabled: {
    opacity: 0.5,
    cursor: "default",
  },
});

const labelStyles = stylex.create({
  label: { flex: 1, minWidth: 0 },
});

// Copied from Astryx 0.7.35 `CommandPalette/CommandPaletteFooter.tsx`.
const footerStyles = stylex.create({
  footer: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacingVars["--spacing-4"],
    paddingInline: spacingVars["--spacing-4"],
    paddingBlock: spacingVars["--spacing-2"],
    flexShrink: 0,
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  hint: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
});

export { CommandAnswer as CommandPaletteAnswer } from "./searchCombobox.ts";

export interface CommandPaletteItem {
  /** What `Picked` carries. Unique among the items. */
  readonly value: string;
  /** Drawn, and what the search text is matched against. */
  readonly label: string;
  /** The heading the command is listed under; without one it comes last. */
  readonly group?: string | undefined;
  /** A glyph, or a registered name, before the label. */
  readonly icon?: Glyph | IconName | NamespacedIconName | undefined;
  /** The command's own shortcut, drawn after the label, as `Kbd`'s `keys`. */
  readonly shortcut?: string | undefined;
  readonly disabled?: boolean | undefined;
}

type PaletteParts<M> = Parameters<
  NonNullable<Parameters<typeof SearchCombobox<M>>[1]["view"]>
>[0];

/** The props that draw the palette, with Astryx's names and values. */
export interface CommandPaletteLookProps<M, R = never> {
  /** Names the dialog; "Command palette" by default. */
  readonly label?: string | undefined;
  /** The search field's placeholder; "Search…" by default. */
  readonly placeholder?: string | undefined;
  /** Drawn when nothing matches; "No results" by default. */
  readonly emptySearchText?: string | undefined;
  /** Drawn with no text and no items; "Type to search" by default. */
  readonly emptyBootstrapText?: string | undefined;
  /** The picked command, for a palette that picks one of a list. */
  readonly value?: string | null | undefined;
  /** Drawn in place of the footer's keyboard hints, in their text style. */
  readonly footer?: View.Input<M, R>;
  /** 640 by default. Numbers are pixels. */
  readonly width?: number | string | undefined;
  /** 480 by default. Numbers are pixels. */
  readonly maxHeight?: number | string | undefined;
}

export interface CommandPaletteOptions<
  M,
  R = never,
> extends CommandPaletteLookProps<M, R> {
  /** Names the instance under its parent; two palettes there each need one. */
  readonly key?: string | undefined;
  /** The kit `Dialog`'s props. */
  readonly props: KitDialog.DialogProps;
  /** The commands, which the text filters by label; `search` replaces them. */
  readonly items?: readonly CommandPaletteItem[] | undefined;
  /** A search the app answers: set `answer` on each `Queried`. */
  readonly search?: CommandSearch | undefined;
  readonly onEmit: {
    /** The kit `Dialog`'s: Escape or a press outside. */
    readonly RequestedClose: (
      event: Extract<
        KitDialog.DialogEvents,
        { readonly _tag: "RequestedClose" }
      >,
    ) => M | undefined;
    /** A command was picked. No `RequestedClose` follows, so close here too. */
    readonly Picked: (event: { readonly value: string }) => M | undefined;
    /** With `search`: asks for what matches `query`, "" as the palette opens. */
    readonly Queried?:
      | ((event: {
          readonly id: number;
          readonly query: string;
        }) => M | undefined)
      | undefined;
  };
}

export const CommandPaletteOmittedProps = {
  isOpen: { rule: "kit-owns-it", reason: "The kit `Dialog`'s `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit `Dialog`'s `RequestedClose`.",
  },
  isInline: {
    rule: "kit-owns-it",
    reason: "The kit `Dialog`'s `props.topLayer: false`.",
  },
  searchSource: {
    rule: "kit-owns-it",
    reason:
      "`items`, which the kit's `contains` matcher filters, or `search`, which the app answers.",
  },
  onValueChange: { rule: "kit-owns-it", reason: "The kit's `Picked`." },
  input: {
    rule: "react-runtime",
    reason: "A React slot; `placeholder` sets what its default draws.",
  },
  renderItem: {
    rule: "react-runtime",
    reason:
      "A React render function; an item draws its `icon`, `label` and `shortcut`.",
  },
} satisfies OmittedProps;

const searchField = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  combobox: PaletteParts<M>,
  placeholder: string | undefined,
) =>
  withStyleX(
    withThemeProps(elementOf(h, "div"), "command-palette-input", {}),
    inputStyles.wrapper,
  ).children(
    withStyleX(elementOf(h, "span"), inputStyles.icon).children(
      Icon(h, { icon: "search", size: "sm" }),
    ),
    withStyleX(combobox.input(dialog.initialFocus(h.input)), [
      focusOutlineStyles.focusVisible,
      inputStyles.input,
    ])
      .attr("enterkeyhint", "search")
      .attr("aria-label", "Search commands")
      .attr("aria-busy", combobox.isBusy ? "true" : undefined)
      .attr("placeholder", placeholder ?? "Search…"),
    combobox.isBusy &&
      withStyleX(elementOf(h, "span"), inputStyles.end).children(
        withStyleX(elementOf(h, "span"), inputStyles.icon).children(
          searchSpinner(h),
        ),
      ),
  );

const commandRow = <M>(
  h: Html.H<M>,
  combobox: PaletteParts<M>,
  item: PaletteParts<M>["listed"][number],
  value: string | null | undefined,
) => {
  const isHighlighted = combobox.highlighted === item.value;
  const isSelected = value === item.value;
  const isDisabled = item.disabled === true;
  return withStyleX(
    withThemeProps(
      combobox.item({ element: elementOf(h, "div"), value: item.value }),
      "command-palette-item",
      {
        highlighted: isHighlighted ? "highlighted" : undefined,
        selected: isSelected ? "selected" : undefined,
        disabled: isDisabled ? "disabled" : undefined,
      },
    ),
    [
      itemStyles.item,
      !isDisabled && interactionOverlayStyles.backgroundColor,
      isHighlighted && itemStyles.highlighted,
      isSelected && itemStyles.selected,
      isDisabled && itemStyles.disabled,
    ],
  )
    .onMount(PressFeedback())
    .children(
      item.icon !== undefined &&
        Icon(h, { icon: item.icon, size: "sm", color: "secondary" }),
      withStyleX(elementOf(h, "span"), labelStyles.label).children(item.label),
      item.shortcut !== undefined &&
        Kbd(h, { key: item.value, keys: item.shortcut }),
    );
};

const emptyTextOf = <M>(
  { note, error }: PaletteParts<M>,
  options: Pick<
    CommandPaletteLookProps<M>,
    "emptySearchText" | "emptyBootstrapText"
  >,
) => {
  switch (note) {
    case "blank": {
      return undefined;
    }
    case "searching": {
      return SEARCHING;
    }
    case "failed": {
      return error;
    }
    case "untyped": {
      return options.emptyBootstrapText ?? "Type to search";
    }
    case "settled": {
      return options.emptySearchText ?? "No results";
    }
  }
};

const results = <M>(
  h: Html.H<M>,
  combobox: PaletteParts<M>,
  options: Pick<
    CommandPaletteOptions<M>,
    "value" | "emptySearchText" | "emptyBootstrapText"
  >,
) => {
  const byValue = new Map(combobox.listed.map((item) => [item.value, item]));
  const rows = (shown: readonly KitCombobox.ComboboxItem[]) =>
    shown.map((item) =>
      commandRow(h, combobox, byValue.get(item.value) ?? item, options.value),
    );
  const emptyText = emptyTextOf(combobox, options);
  const count = combobox.items.length;
  return [
    withStyleX(
      withThemeProps(
        combobox.list(elementOf(h, "div").key("list")),
        "command-palette-list",
        {},
      ),
      !combobox.listEmpty && listStyles.list,
    )
      .attr("aria-label", "Commands")
      .children(
        combobox.groups.flatMap(({ key, items: shown }) =>
          key === undefined
            ? rows(shown)
            : withStyleX(
                withThemeProps(
                  combobox.group({
                    element: elementOf(h, "div").key(`group-${key}`),
                    group: key,
                  }),
                  "command-palette-group",
                  {},
                ),
                listStyles.group,
              ).children(
                withStyleX(
                  withThemeProps(
                    combobox.groupLabel({
                      element: elementOf(h, "div"),
                      group: key,
                    }),
                    "command-palette-group-heading",
                    {},
                  ),
                  listStyles.heading,
                ).children(key),
                rows(shown),
              ),
        ),
      ),
    // Beside the list, so the kit's live region is not in the listbox.
    combobox
      .empty(elementOf(h, "div").key("empty"))
      .children(
        emptyText !== undefined &&
          withStyleX(elementOf(h, "div"), listStyles.list).children(
            withStyleX(
              withThemeProps(elementOf(h, "div"), "command-palette-empty", {}),
              listStyles.empty,
            ).children(emptyText),
          ),
      ),
    withStyleX(
      combobox.status(elementOf(h, "div").key("status")),
      visuallyHiddenStyles.visuallyHidden,
    ).children(
      combobox.note === "settled" && count > 0 ? resultCount(count) : undefined,
    ),
  ];
};

const hint = <M>(h: Html.H<M>, keys: readonly string[], text: string) =>
  withStyleX(elementOf(h, "span"), footerStyles.hint).children(
    keys.map((key) => Kbd(h, { key: `hint-${key}`, keys: key })),
    text,
  );

/**
 * A searchable list of commands in a modal dialog. The app opens it, such as
 * from a shortcut, and closes it on `RequestedClose` and on `Picked`.
 */
export const CommandPalette = <M, R = never>(
  h: Html.H<M>,
  options: CommandPaletteOptions<M, R>,
): View.Child<M, Types.NoInfer<R>> =>
  Dialog<M, R>(
    h,
    {
      key: options.key,
      props: options.props,
      width: options.width ?? 640,
      maxHeight: options.maxHeight ?? 480,
      element: elementOf(h, "div").attr(
        "aria-label",
        options.label ?? "Command palette",
      ),
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: options.onEmit.RequestedClose,
        Settled: () => undefined,
      },
    },
    (dialog) =>
      SearchCombobox<M, R>(h, {
        props: {
          inline: true,
          autoHighlight: true,
          openOnInputClick: false,
          value: options.value,
          items: options.items ?? [],
          search: options.search,
          isShown: options.props.open,
          ungrouped: "last",
        },
        onEmit: {
          Picked: ({ value }) =>
            typeof value === "string"
              ? options.onEmit.Picked({ value })
              : undefined,
          RequestedInputValue: () => undefined,
          ChangedOpen: () => undefined,
          Queried: options.onEmit.Queried ?? (() => undefined),
        },
        view: (combobox) =>
          Layout(h, {
            header: LayoutHeader(
              h,
              { hasDivider: true, padding: 0 },
              searchField(h, dialog, combobox, options.placeholder),
            ),
            content: LayoutContent(h, { padding: 0 }).children(
              results(h, combobox, options),
            ),
            footer: LayoutFooter(
              h,
              { hasDivider: true, padding: 0 },
              withStyleX(
                withThemeProps(
                  elementOf(h, "div"),
                  "command-palette-footer",
                  {},
                ),
                footerStyles.footer,
              ).children(
                options.footer ?? [
                  hint(h, ["up", "down"], "Navigate"),
                  hint(h, ["enter"], "Select"),
                  hint(h, ["escape"], "Close"),
                ],
              ),
            ),
          }),
      }),
  );
