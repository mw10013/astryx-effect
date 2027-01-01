// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TreeList`, ported from Astryx 0.7.35 `TreeList/TreeList.tsx`,
 * `TreeList/TreeListItem.tsx` and `TreeList/TreeListBranches.tsx`, whose
 * styles are copied, since Astryx keeps them private.
 *
 * The kit has no tree, so the port owns which rows are expanded, starting
 * from each item's `isExpanded`, and the one row in the tab order.
 *
 * Typing goes to the next visible row whose label starts with the text, by the
 * kit's `Typeahead`, which folds case but not accents. A text field in a row
 * keeps all its keys.
 *
 * Left out: 44 px rows under touch.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import type * as Types from "effect/Types";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitButton from "effect/ui/kit/Button";
import * as ListNavigation from "effect/ui/kit/ListNavigation";
import * as Typeahead from "effect/ui/kit/Typeahead";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import { ReadDirection } from "./focusMounts.ts";
import { stretchedStyles } from "./focusOwner.ts";
import { Icon } from "./Icon.ts";
import { indicatorOf } from "./indicators.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  relFor,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { type AnimatedLayout, layoutScope, ListLayout } from "./listLayout.ts";
import { PRESS_ACTION, PRESSABLE } from "./pressFeedback.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

export type TreeListDensity = "compact" | "balanced" | "spacious";
export type TreeListVariant = "lineGuides" | "noGuides";

// Copied from Astryx 0.7.35 `TreeList/TreeList.tsx`.
const treeStyles = stylex.create({
  root: {
    position: "relative",
    isolation: "isolate",
    "--tree-list-indent": spacingVars["--spacing-4"],
    "--tree-list-row-gap": spacingVars["--spacing-0-5"],
  },
  list: {
    margin: 0,
    padding: 0,
    listStyleType: "none",
  },
  header: {
    marginBottom: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.35 `TreeList/TreeListItem.tsx`.
const styles = stylex.create({
  wrapper: {
    listStyleType: "none",
    margin: 0,
    padding: 0,
    position: "relative",
    width: "100%",
    "--_tree-focus-z": {
      default: "auto",
      ":focus-visible": "2",
    },
    outline: "none",
  },
  childGroup: {
    margin: 0,
    padding: 0,
    listStyleType: "none",
  },
  treeBranches: {
    paddingInlineStart: spacingVars["--spacing-2"],
  },
  rowWrapper: {
    position: "relative",
    paddingBlock: "calc(var(--tree-list-row-gap, 0px) / 2)",
  },
  contentWrapper: {
    borderRadius: radiusVars["--radius-element"],
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    overflow: "hidden",
    position: "relative",
    boxSizing: "border-box",
    textAlign: "start",
  },
  focusLift: {
    zIndex: {
      default: "var(--_tree-focus-z, auto)",
      ":has(:focus-visible)": 2,
    },
  },
  plainRowFocusRing: {
    outline: "var(--_focus-outline, none)",
    outlineOffset: "var(--_focus-outline-offset, 0)",
  },
  publishedFocusLift: {
    zIndex: "var(--_tree-focus-z, auto)",
  },
  indentedContent: {
    display: "flex",
    flex: 1,
    minWidth: 0,
    alignItems: "inherit",
    gap: "inherit",
    paddingInlineStart: "var(--_tree-indent, 0px)",
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-image",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  disabled: {
    cursor: "default",
    opacity: 0.5,
    pointerEvents: "none",
  },
  selected: {
    backgroundColor: colorVars["--color-accent-muted"],
  },
  invisibleButton: {
    cursor: {
      default: "inherit",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    font: "inherit",
    color: "inherit",
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
    outline: "none",
  },
  invisibleAnchor: {
    cursor: {
      default: "inherit",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    font: "inherit",
    color: "inherit",
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
    textDecoration: "none",
    outline: "none",
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
  },
  label: {
    color: colorVars["--color-text-primary"],
  },
  description: {
    color: colorVars["--color-text-secondary"],
  },
  startContent: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
  },
  endContent: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    marginInlineStart: "auto",
  },
  chevronButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: spacingVars["--spacing-4"],
    height: spacingVars["--spacing-4"],
    fontSize: spacingVars["--spacing-4"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: colorVars["--color-icon-secondary"],
    borderRadius: radiusVars["--radius-inner"],
  },
  chevronSvg: {
    display: "flex",
    width: spacingVars["--spacing-4"],
    height: spacingVars["--spacing-4"],
    fontSize: spacingVars["--spacing-4"],
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronExpanded: {
    transform: {
      default: "rotate(90deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(90deg)",
    },
  },
  chevronCollapsed: {
    transform: {
      default: "rotate(0deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(0deg)",
    },
  },
});

const densityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
});

const descriptionSizeStyles = stylex.create({
  compact: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  balanced: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  spacious: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
});

const GUIDE_COLUMN_WIDTH = spacingVars["--spacing-5"];
const GUIDE_COLUMN_START = `calc(${spacingVars["--spacing-2"]} + ${spacingVars["--spacing-4"]} / 2 - ${GUIDE_COLUMN_WIDTH} / 2)`;

// Copied from Astryx 0.7.35 `TreeList/TreeListBranches.tsx`.
const guideStyles = stylex.create({
  container: {
    height: "100%",
    insetBlockStart: 0,
    position: "absolute",
    width: GUIDE_COLUMN_WIDTH,
    zIndex: 1,
    pointerEvents: "none",
  },
  verticalLine: {
    borderRadius: 1,
    insetInlineStart: 0,
    margin: "auto",
    position: "absolute",
    insetInlineEnd: 0,
    width: 1,
    backgroundColor: colorVars["--color-border-emphasized"],
  },
  verticalFull: {
    height: "calc(100% + 1px)",
  },
  verticalLast: {
    height: "calc(100% - var(--tree-list-row-gap, 0px) / 2)",
  },
});

const CHEVRON_COLUMN = `${spacingVars["--spacing-4"]} + ${spacingVars["--spacing-2"]}`;

const stretchedControlStyles = stylex.create({
  overRow: {
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      zIndex: -1,
    },
  },
});

type KitButtonOptions<M> = NonNullable<
  Parameters<typeof KitButton.Button<M>>[1]
>;

/** One row of the tree, with its children nested in it. */
export interface TreeListItemData<M, R = never> {
  /** Unique in the tree. */
  readonly id: string;
  /** Names the row. */
  readonly label: View.Input<M, R>;
  /** Below the label. */
  readonly description?: string | undefined;
  /** Before the label, such as an icon. */
  readonly startContent?: View.Input<M, R> | undefined;
  /** After the label, such as a badge or a button. */
  readonly endContent?: View.Input<M, R> | undefined;
  /** The nested rows; with any, the row is a folder that expands. */
  readonly children?: readonly TreeListItemData<M, R>[] | undefined;
  /** Sent when the row is pressed. A folder then expands by its chevron. */
  readonly onPress?: KitButtonOptions<M>["onPress"];
  /** Makes the row a link, unless it has `onPress`. */
  readonly href?: string | undefined;
  /** The link's `target`. */
  readonly target?: string | undefined;
  /** Dims the row, which the arrow keys then skip. */
  readonly isDisabled?: boolean | undefined;
  /** Fills the row and marks it `aria-selected`. */
  readonly isSelected?: boolean | undefined;
  /** Whether a folder is expanded until the user expands or collapses it. */
  readonly isExpanded?: boolean | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The props that draw the tree, with Astryx's names and values. */
export interface TreeListLookProps<M, R = never> {
  readonly items: readonly TreeListItemData<M, R>[];
  /** Glide keyed rows and optionally following content inside an ancestor. */
  readonly animatedLayout?: AnimatedLayout | undefined;
  /** The rows' spacing; `balanced` by default. */
  readonly density?: TreeListDensity | undefined;
  /** `lineGuides`, by default, connects a folder's rows; `noGuides` only indents them. */
  readonly variant?: TreeListVariant | undefined;
  /** Drawn above the tree, which it names. */
  readonly header?: View.Input<M, R> | undefined;
  /** The tree's accessible name, when it has no `header`. */
  readonly "aria-label"?: string | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface TreeListProps<M, R = never> extends TreeListLookProps<M, R> {
  /** Each of two trees in one component's view needs its own. */
  readonly key?: string | undefined;
}

export const TreeListOmittedProps = {} satisfies OmittedProps;

const Row = Schema.Struct({
  id: Schema.String,
  typeaheadText: Schema.String,
  parent: Schema.NullOr(Schema.String),
  isFolder: Schema.Boolean,
  isExpanded: Schema.Boolean,
  isDisabled: Schema.Boolean,
  isSelected: Schema.Boolean,
  hasAction: Schema.Boolean,
});
type Row = typeof Row.Type;

const textOf = <M, R>(label: View.Input<M, R>) =>
  View.children<M>([label]).map(View.textOf).join("").trim();

const rowsOf = <M, R>(
  items: readonly TreeListItemData<M, R>[],
  parent: string | null = null,
): readonly Row[] =>
  items.flatMap((item) => [
    {
      id: item.id,
      typeaheadText: textOf(item.label),
      parent,
      isFolder: isFolder(item),
      isExpanded: item.isExpanded === true,
      isDisabled: item.isDisabled === true,
      isSelected: item.isSelected === true,
      hasAction: item.onPress !== undefined || item.href !== undefined,
    },
    ...rowsOf(item.children ?? [], item.id),
  ]);

const isFolder = <M, R>(item: TreeListItemData<M, R>) =>
  item.children !== undefined && item.children.length > 0;

const TreeModel = Schema.Struct({
  expandedOverrides: Schema.Record(Schema.String, Schema.Boolean),
  active: Schema.NullOr(Schema.String),
  hasFocus: Schema.Boolean,
  isRtl: Schema.Boolean,
  typeahead: Typeahead.State,
});
type TreeModel = typeof TreeModel.Type;

const TreeMessage = UiSchema.TaggedEnum({
  Toggled: { id: Schema.String },
  ChangedRows: {},
  PressedKey: { id: Schema.String, key: Schema.String },
  TypedText: { id: Schema.String, key: Schema.String },
  StoppedTyping: {},
  FocusedRow: { id: Schema.String },
  LeftTree: {},
  FoundDirection: { isRtl: Schema.Boolean },
});

const isExpanded = (
  row: Row,
  expandedOverrides: TreeModel["expandedOverrides"],
) => row.isFolder && (expandedOverrides[row.id] ?? row.isExpanded);

const visibleRows = (
  rows: readonly Row[],
  expandedOverrides: TreeModel["expandedOverrides"],
): readonly Row[] => {
  const open = new Set<string | null>([null]);
  return rows.filter((row) => {
    if (!open.has(row.parent)) return false;
    if (isExpanded(row, expandedOverrides)) open.add(row.id);
    return true;
  });
};

const isEnabled = (row: Row) => !row.isDisabled;

const tabStopOf = (visible: readonly Row[], active: string | null) => {
  const enabled = visible.filter(isEnabled);
  return (
    enabled.find(({ id }) => id === active) ??
    enabled.find(({ isSelected }) => isSelected) ??
    enabled[0]
  )?.id;
};

const nearestFolder = (
  rows: readonly Row[],
  id: string | null,
  accepts: (row: Row) => boolean,
): Row | undefined => {
  const parent = rows.find((row) => row.id === id)?.parent ?? null;
  const folder = rows.find((row) => row.id === parent);
  return folder === undefined || accepts(folder)
    ? folder
    : nearestFolder(rows, folder.id, accepts);
};

const RowRef = Html.ref("AstryxTreeListRow", "li");
const ActionRef = Renderer.ref("AstryxTreeListAction");

const focusOn = (row: Row) =>
  HtmlCommand.Focus.make({ ref: RowRef.at(row.id) }).pipe(Command.asNoop);

const ClickAction = Command.make(
  "AstryxTreeList.ClickAction",
  { args: { ref: Renderer.Ref } },
  ({ ref }) =>
    Renderer.Refs.use((refs) => refs.lookup(ref)).pipe(
      Effect.map((found) => {
        if (Option.isSome(found)) (found.value as HTMLElement).click();
        return Component.noop;
      }),
    ),
);

const TREE_KEYS = new Set(["ArrowLeft", "ArrowRight", "Enter", " "]);

const HeldTree = Html.component({
  name: "AstryxTreeList",
  props: Schema.Struct({ rows: Schema.Array(Row) }),
  model: TreeModel,
  message: TreeMessage,
  restore: false,
}).make({
  init: () => ({
    expandedOverrides: {},
    active: null,
    hasFocus: false,
    isRtl: false,
    typeahead: Typeahead.initial,
  }),
  onPropsChange: () => TreeMessage.ChangedRows(),
  update: ($, message) => {
    const { model } = $;
    const { rows } = $.props;
    const focusRow = (row: Row | undefined) =>
      row === undefined ? model : $.run(focusOn(row));
    const setOverrides = (
      expandedOverrides: TreeModel["expandedOverrides"],
    ) => {
      const visible = visibleRows(rows, expandedOverrides);
      const next = $.set({ ...model, expandedOverrides });
      if (!model.hasFocus || visible.some(({ id }) => id === model.active)) {
        return next;
      }
      const folder = nearestFolder(rows, model.active, (row) =>
        visible.includes(row),
      );
      return folder === undefined ? next : next.run(focusOn(folder));
    };
    const toggle = (row: Row) =>
      setOverrides({
        ...model.expandedOverrides,
        [row.id]: !isExpanded(row, model.expandedOverrides),
      });

    return TreeMessage.match(message, {
      ChangedRows: () => setOverrides(model.expandedOverrides),
      FocusedRow: ({ id }) => ({ ...model, active: id, hasFocus: true }),
      LeftTree: () => ({ ...model, hasFocus: false }),
      FoundDirection: ({ isRtl }) => ({ ...model, isRtl }),
      Toggled: ({ id }) => {
        const row = rows.find((candidate) => candidate.id === id);
        return row === undefined ? model : toggle(row);
      },
      TypedText: ({ id, key }) => {
        const visible = visibleRows(rows, model.expandedOverrides);
        const { state, index } = Typeahead.step(
          model.typeahead,
          key,
          visible.map(({ typeaheadText, isDisabled }) => ({
            label: typeaheadText,
            disabled: isDisabled,
          })),
          visible.findIndex((row) => row.id === id),
        );
        const next = $.set({ ...model, typeahead: state }).run(
          Typeahead.waitReset(TreeMessage.StoppedTyping),
        );
        const found = visible[index];
        return found === undefined ? next : next.run(focusOn(found));
      },
      StoppedTyping: () => ({
        ...model,
        typeahead: Typeahead.reset(model.typeahead),
      }),
      PressedKey: ({ id, key }) => {
        const row = rows.find((candidate) => candidate.id === id);
        if (row === undefined) return model;
        const enabled = visibleRows(rows, model.expandedOverrides).filter(
          (other) => isEnabled(other) || other === row,
        );
        const index = ListNavigation.target(key, {
          at: enabled.indexOf(row),
          last: enabled.length - 1,
          loop: "none",
        });
        if (index !== undefined) return focusRow(enabled[index]);
        if (row.isDisabled) return model;
        const isOpen = isExpanded(row, model.expandedOverrides);
        const sideways = ListNavigation.arrowKeys("horizontal", model.isRtl);
        if (key === sideways.next) {
          if (row.isFolder && !isOpen) return toggle(row);
          return focusRow(enabled.find(({ parent }) => parent === id));
        }
        if (key === sideways.previous) {
          return isOpen
            ? toggle(row)
            : focusRow(nearestFolder(rows, id, isEnabled));
        }
        if (row.hasAction) {
          return $.run(ClickAction.make({ ref: ActionRef.at(id) }));
        }
        return row.isFolder ? toggle(row) : model;
      },
    });
  },
  parts: (p, model) => {
    const visible = visibleRows(p.props.rows, model.expandedOverrides);
    const open = new Set(
      visible
        .filter((row) => isExpanded(row, model.expandedOverrides))
        .map(({ id }) => id),
    );
    const tabStop = tabStopOf(visible, model.active);
    return {
      isOpen: (id: string) => open.has(id),
      headerId: p.id("header"),
      labelId: (id: string) => p.id("label", id),
      descriptionId: (id: string) => p.id("description", id),
      tree: p.part("ul", (b) =>
        b
          .attr("role", "tree")
          .on("focusout", ({ within }) =>
            within ? undefined : TreeMessage.LeftTree(),
          )
          .onMount(
            ReadDirection().pipe(
              Mount.map((isRtl) => TreeMessage.FoundDirection({ isRtl })),
            ),
          ),
      ),
      row: p.part("li", (b, id: string) =>
        b
          .attr("role", "treeitem")
          .attr("tabindex", id === tabStop ? "0" : "-1")
          .ref(RowRef.at(id))
          .on("focusin", TreeMessage.FocusedRow({ id }))
          .on(
            "keydown",
            (event) =>
              event.editable
                ? undefined
                : Typeahead.isPrintable(event) &&
                    (event.key !== " " || Typeahead.isTyping(model.typeahead))
                  ? TreeMessage.TypedText({ id, key: event.key })
                  : ListNavigation.isKey(event) ||
                      (TREE_KEYS.has(event.key) &&
                        !event.composing &&
                        !event.alt &&
                        !event.ctrl &&
                        !event.meta &&
                        !event.shift)
                    ? TreeMessage.PressedKey({ id, key: event.key })
                    : undefined,
            { preventDefault: true },
          ),
      ),
      action: p.part((b, id: string) => b.ref(ActionRef.at(id))),
      toggle: p.part("button", (b, id: string) =>
        b.on("click", TreeMessage.Toggled({ id })),
      ),
      /** Keeps the keys a control in a row takes from reaching the row. */
      content: p.part("span", (b) => b.on("keydown", () => undefined)),
    };
  },
});

interface RowParts<M> {
  readonly isOpen: (id: string) => boolean;
  readonly labelId: (id: string) => string;
  readonly descriptionId: (id: string) => string;
  readonly row: (li: ElementOf<M, "li">, id: string) => ElementOf<M, "li">;
  readonly action: <T extends "a" | "button">(
    control: ElementOf<M, T>,
    id: string,
  ) => ElementOf<M, T>;
  readonly toggle: (
    button: ElementOf<M, "button">,
    id: string,
  ) => ElementOf<M, "button">;
  readonly content: (span: ElementOf<M, "span">) => ElementOf<M, "span">;
}

interface Tree<M> {
  readonly parts: RowParts<M>;
  readonly density: TreeListDensity;
  readonly hasGuides: boolean;
  readonly hasFolders: boolean;
}

interface Place {
  readonly index: number;
  readonly count: number;
  readonly ancestorsAreLast: readonly boolean[];
}

const drawGuides = <M>(
  h: Html.H<M>,
  { index, count, ancestorsAreLast }: Place,
) => {
  const own = ancestorsAreLast.length - 1;
  return ancestorsAreLast.map((_, level) => {
    const isOwn = level === own;
    if (!isOwn && ancestorsAreLast[level + 1]) return null;
    return withStyleX(elementOf(h, "div"), [guideStyles.container], {
      insetInlineStart: `calc(${GUIDE_COLUMN_START} + ${String(level)} * var(--tree-list-indent))`,
    }).children(
      withStyleX(withThemeProps(elementOf(h, "div"), "tree-list-guide", {}), [
        guideStyles.verticalLine,
        isOwn && index === count - 1
          ? guideStyles.verticalLast
          : guideStyles.verticalFull,
      ]),
    );
  });
};

const drawRow = <M, R>(
  h: Html.H<M>,
  tree: Tree<M>,
  item: TreeListItemData<M, R>,
  place: Place,
): ElementOf<M, "li", R> => {
  const { parts, density } = tree;
  const { id } = item;
  const { ancestorsAreLast } = place;
  const level = ancestorsAreLast.length;
  const isDisabled = item.isDisabled === true;
  const isSelected = item.isSelected === true;
  const hasChildren = isFolder(item);
  const isOpen = parts.isOpen(id);
  const expanded = isOpen ? "true" : "false";
  const isButton = item.onPress !== undefined;
  const isLink = !isButton && item.href !== undefined;
  const isInteractive = isButton || isLink || hasChildren;
  const labelId = parts.labelId(id);
  const descriptionId =
    item.description === undefined ? undefined : parts.descriptionId(id);
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);

  const texts = [
    withThemeProps(span([styles.label]), "tree-list-item-label", {
      selected: isSelected ? "selected" : undefined,
    })
      .id(labelId)
      .children(item.label),
    descriptionId !== undefined &&
      span([styles.description, descriptionSizeStyles[density]])
        .id(descriptionId)
        .children(item.description),
  ];
  const named = <T extends "a" | "button">(tag: T) =>
    parts
      .action(
        withStyleX(elementOf(h, tag), [
          tag === "a" ? styles.invisibleAnchor : styles.invisibleButton,
          stretchedControlStyles.overRow,
        ]),
        id,
      )
      .attr("tabindex", "-1")
      .attr("aria-labelledby", labelId)
      .attr("aria-describedby", descriptionId)
      .attr(PRESS_ACTION, "")
      .children(...texts);
  const main = isButton
    ? KitButton.Button(h, {
        element: named("button"),
        props: { disabled: isDisabled, focusableWhenDisabled: true },
        onPress: item.onPress,
      })
    : isLink
      ? isDisabled
        ? named("a").attr("role", "link").attr("aria-disabled", "true")
        : named("a")
            .attr("href", item.href)
            .attr("target", item.target)
            .attr("rel", relFor(item.target, undefined))
      : span([styles.content]).children(...texts);

  const themeDisclosure = indicatorOf(h, "tree-disclosure");
  const toggle = withThemeProps(
    withStyleX(elementOf(h, "button"), [
      styles.chevronButton,
      !isButton && !isLink && stretchedControlStyles.overRow,
    ]),
    "tree-list-chevron",
    { state: isOpen ? "expanded" : "collapsed" },
  )
    .attr("type", "button")
    .attr("tabindex", "-1")
    .attr("aria-expanded", expanded)
    .attr("aria-label", "Toggle children")
    .attr(PRESS_ACTION, isButton || isLink ? undefined : "")
    .attr("aria-disabled", isDisabled ? "true" : undefined)
    .children(
      themeDisclosure === undefined
        ? Icon(h, {
            icon: "chevronRight",
            size: "sm",
            color: "inherit",
            xstyle: [
              styles.chevronSvg,
              isOpen ? styles.chevronExpanded : styles.chevronCollapsed,
            ],
          })
        : withStyleX(elementOf(h, "span"), styles.chevronSvg)
            .attr("aria-hidden", "true")
            .children(
              themeDisclosure(h, { state: isOpen ? "expanded" : "collapsed" }),
            ),
    );

  const indent = `${String(level)} * var(--tree-list-indent)`;
  const row = withStyleX(
    withThemeProps(elementOf(h, "div"), "tree-list-item", {
      density,
      selected: isSelected ? "selected" : undefined,
      disabled: isDisabled ? "disabled" : undefined,
    }),
    [
      isInteractive
        ? focusOutlineStyles.focusWithinOrPublished
        : styles.plainRowFocusRing,
      styles.contentWrapper,
      isInteractive ? styles.focusLift : styles.publishedFocusLift,
      densityStyles[density],
      isInteractive && styles.interactive,
      isInteractive && interactionOverlayStyles.backgroundImage,
      isInteractive && !isDisabled && stretchedStyles.card,
      isDisabled && styles.disabled,
      isSelected && styles.selected,
      item.xstyle,
    ],
    {
      "--_tree-indent":
        tree.hasFolders && !hasChildren
          ? `calc(${indent} + ${CHEVRON_COLUMN})`
          : `calc(${indent})`,
    },
  ).children(
    withStyleX(elementOf(h, "div"), [styles.indentedContent]).children(
      hasChildren && (isDisabled ? toggle : parts.toggle(toggle, id)),
      isRenderable(item.startContent) &&
        parts.content(span([styles.startContent])).children(item.startContent),
      main.key("main"),
      isRenderable(item.endContent) &&
        parts.content(span([styles.endContent])).children(item.endContent),
    ),
  );

  return parts
    .row(
      withStyleX(elementOf(h, "li"), [
        focusOutlineStyles.publishFocusVisibleVars,
        styles.wrapper,
      ]),
      id,
    )
    .key(id)
    .attr("data-astryx-item-key", id)
    .attr("aria-labelledby", labelId)
    .attr("aria-describedby", descriptionId)
    .attr("aria-expanded", hasChildren ? expanded : undefined)
    .attr("aria-selected", isSelected ? "true" : undefined)
    .attr("aria-disabled", isDisabled ? "true" : undefined)
    .attr("aria-level", String(level + 1))
    .attr("aria-posinset", String(place.index + 1))
    .attr("aria-setsize", String(place.count))
    .children(
      withStyleX(elementOf(h, "div"), [styles.rowWrapper]).children(
        tree.hasGuides &&
          withStyleX(elementOf(h, "div"), [styles.treeBranches]).children(
            drawGuides(h, place),
          ),
        isInteractive ? row.attr(PRESSABLE, "") : row,
      ),
      isOpen &&
        withStyleX(elementOf(h, "ul"), [styles.childGroup])
          .attr("role", "group")
          .children(
            drawRows(h, tree, item.children ?? [], [
              ...ancestorsAreLast,
              place.index === place.count - 1,
            ]),
          ),
    );
};

const drawRows = <M, R>(
  h: Html.H<M>,
  tree: Tree<M>,
  items: readonly TreeListItemData<M, R>[],
  ancestorsAreLast: readonly boolean[],
): readonly ElementOf<M, "li", R>[] =>
  items.map((item, index) =>
    drawRow(h, tree, item, { index, count: items.length, ancestorsAreLast }),
  );

/** A tree of nested rows that the user expands and collapses. */
export const TreeList = <M, R = never>(
  h: Html.H<M>,
  props: TreeListProps<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const { items, density = "balanced", variant = "lineGuides" } = props;
  const hasHeader = isRenderable(props.header);
  return HeldTree(h, {
    key: props.key,
    props: { rows: rowsOf(items) },
    view: (parts) =>
      withStyleX(
        withThemeProps(elementOf(h, "div"), "tree-list", { density, variant }),
        [treeStyles.root, props.xstyle],
      )
        .attr("data-layout-container", layoutScope(props.animatedLayout))
        .onMount(ListLayout())
        .children(
          hasHeader &&
            withStyleX(elementOf(h, "div"), [treeStyles.header])
              .id(parts.headerId)
              .children(props.header),
          parts
            .tree(withStyleX(elementOf(h, "ul"), [treeStyles.list]))
            .attr("aria-label", hasHeader ? undefined : props["aria-label"])
            .attr("aria-labelledby", hasHeader ? parts.headerId : undefined)
            .children(
              drawRows(
                h,
                {
                  parts,
                  density,
                  hasGuides: variant === "lineGuides",
                  hasFolders: items.some(isFolder),
                },
                items,
                [],
              ),
            ),
        ),
  });
};
