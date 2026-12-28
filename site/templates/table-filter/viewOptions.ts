/** The view options: which columns, how dense, what is pinned, how grouped. */

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  borderVars,
  colorVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { List } from "astryx-effect/List.ts";
import { Popover } from "astryx-effect/Popover.ts";
import { RadioList } from "astryx-effect/RadioList.ts";
import { Section } from "astryx-effect/Section.ts";
import { SortableList } from "astryx-effect/SortableList.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";
import {
  Columns3 as Columns3Svg,
  Pin as PinSvg,
  Plus as PlusSvg,
  Table2 as Table2Svg,
  Table as TableSvg,
} from "lucide-static";

import { textButtonStyles } from "./look.ts";
import {
  ALL_COLUMNS,
  type Choice,
  COLUMN_LABEL,
  type ColumnKey,
  DEFAULT_COLUMNS,
  DENSITIES,
  GROUPINGS,
  Message,
  type Model,
  PINNED_END,
  PINNED_START,
  type TableView,
  ViewSection,
} from "./model.ts";

const Plus = svg(PlusSvg);

const styles = stylex.create({
  popover: { blockSize: 448 },
  panelAction: { flexShrink: 0 },
  rail: { width: 184, flexShrink: 0 },
  railItem: { width: "100%", justifyContent: "flex-start" },
  pane: { minWidth: 0, blockSize: "100%" },
  tabs: { paddingInline: spacingVars["--spacing-4"] },
  panels: { flexGrow: 1, minHeight: 0 },
  panel: {
    flexBasis: 0,
    flexGrow: 1,
    minBlockSize: 0,
    minWidth: 0,
    overflow: "hidden",
  },
  panelDivider: {
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
  },
  panelHeader: {
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
  },
  panelBody: {
    flexGrow: 1,
    minBlockSize: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
  },
  empty: { textAlign: "center" },
});

const SECTIONS: readonly {
  readonly value: ViewSection;
  readonly label: string;
  readonly icon: Glyph;
}[] = [
  { value: "columns", label: "Columns", icon: svg(Columns3Svg) },
  { value: "density", label: "Density", icon: svg(TableSvg) },
  { value: "pinned", label: "Sticky Columns", icon: svg(PinSvg) },
  { value: "grouping", label: "Grouping", icon: svg(Table2Svg) },
];

const SectionTabs = makeTabList({ value: ViewSection });

/** The button that moves a column to the other list, in whichever it is. */
export const ColumnButton = Html.ref("TableFilter.column", "button");

const columnPanel = (
  h: Html.H<Message>,
  options: {
    readonly title: string;
    readonly action: string;
    readonly isActionDisabled: boolean;
    readonly onAction: Message;
    readonly isSecond?: boolean;
  },
  list: View.Input<Message>,
) =>
  VStack(h, {
    xstyle: [styles.panel, options.isSecond === true && styles.panelDivider],
  }).children(
    HStack(h, {
      gap: 2,
      vAlign: "center",
      hAlign: "between",
      paddingBlock: 2,
      paddingInline: 4,
      xstyle: styles.panelHeader,
    }).children(
      Text(h, { type: "label", color: "secondary" }).children(options.title),
      Button(h, {
        label: options.action,
        variant: "ghost",
        size: "sm",
        xstyle: [textButtonStyles.root, styles.panelAction],
        props: {
          disabled: options.isActionDisabled,
          focusableWhenDisabled: true,
        },
        onPress: options.onAction,
      }),
    ),
    VStack(h, { xstyle: styles.panelBody }).children(list),
  );

const columnsPanel = (h: Html.H<Message>, view: TableView) => {
  const { columns } = view;
  const available = ALL_COLUMNS.filter((key) => !columns.includes(key));
  const show = (next: readonly ColumnKey[]) =>
    Message.ChangedView({ view: { ...view, columns: next } });
  return HStack(h, { xstyle: styles.panels }).children(
    columnPanel(
      h,
      {
        title: "Displayed columns",
        action: "Restore",
        isActionDisabled: columns.join(",") === DEFAULT_COLUMNS.join(","),
        onAction: show(DEFAULT_COLUMNS),
      },
      SortableList(
        h,
        {
          key: "columns",
          label: "Displayed columns",
          density: "compact",
          handlePlacement: "start",
          onEmit: ({ from, to }) => show(moved(columns, from, to)),
        },
        columns.map((key) => ({
          id: key,
          label: COLUMN_LABEL[key],
          endContent:
            // The job names its row, so a table without it says nothing.
            key === "summary"
              ? Tooltip(h, {
                  key: "locked",
                  content: "Job names every row, so it cannot be removed.",
                  touchTrigger: "tap",
                  view: ({ trigger }) =>
                    IconButton(h, {
                      label: "Remove Job",
                      variant: "ghost",
                      size: "sm",
                      icon: Icon(h, { icon: "close", size: "sm" }),
                      tooltip: trigger,
                      props: { disabled: true, focusableWhenDisabled: true },
                    }),
                })
              : IconButton(h, {
                  label: `Remove ${COLUMN_LABEL[key]}`,
                  variant: "ghost",
                  size: "sm",
                  icon: Icon(h, { icon: "close", size: "sm" }),
                  onPress: Message.ToggledColumn({ column: key }),
                }).ref(ColumnButton.at(key)),
        })),
      ),
    ),
    columnPanel(
      h,
      {
        title: "Available columns",
        action: "Select all",
        isActionDisabled: available.length === 0,
        onAction: show([...columns, ...available]),
        isSecond: true,
      },
      available.length === 0
        ? VStack(h, { padding: 4, xstyle: styles.empty }).children(
            Text(h, { type: "supporting", color: "secondary" }).children(
              "All columns are displayed.",
            ),
          )
        : List(
            h,
            {
              density: "compact",
              header: VisuallyHidden(h).children("Available columns"),
            },
            available.map((key) => ({
              label: COLUMN_LABEL[key],
              endContent: IconButton(h, {
                label: `Add ${COLUMN_LABEL[key]}`,
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon: Plus, size: "sm" }),
                onPress: Message.ToggledColumn({ column: key }),
              }).ref(ColumnButton.at(key)),
            })),
          ),
    ),
  );
};

const moved = <T>(items: readonly T[], from: number, to: number) => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

const choiceList = <V extends string>(
  h: Html.H<Message>,
  options: {
    readonly label: string;
    readonly isLabelHidden?: boolean;
    readonly isDisabled?: boolean;
    readonly choices: readonly Choice<V>[];
    readonly value: V;
    readonly onPick: (value: V) => Message;
  },
) =>
  RadioList(
    h,
    {
      label: options.label,
      isLabelHidden: options.isLabelHidden,
      props: {
        value: options.value,
        name: options.label,
        disabled: options.isDisabled,
      },
      onEmit: {
        Picked: ({ value }) => {
          const choice = options.choices.find((item) => item.value === value);
          return choice && options.onPick(choice.value);
        },
      },
    },
    options.choices,
  );

const sectionBody = (h: Html.H<Message>, model: Model) => {
  const { view, viewSection, isCompact } = model;
  const change = (part: Partial<TableView>) =>
    Message.ChangedView({ view: { ...view, ...part } });
  const padded = VStack(h, { gap: 4, paddingInline: 4, paddingBlockEnd: 4 });
  switch (viewSection) {
    case "columns": {
      return columnsPanel(h, view);
    }
    case "density": {
      return padded.children(
        choiceList(h, {
          label: "Density",
          isLabelHidden: true,
          choices: DENSITIES,
          value: view.density,
          onPick: (density) => change({ density }),
        }),
      );
    }
    case "pinned": {
      return padded.children(
        isCompact &&
          Text(h, { type: "supporting", color: "secondary" }).children(
            "Freezing is off on a narrow screen: a pinned column would leave too little width to scroll the rest.",
          ),
        choiceList(h, {
          label: "First columns",
          isDisabled: isCompact,
          choices: PINNED_START,
          value: isCompact ? "none" : view.pinnedStart,
          onPick: (pinnedStart) => change({ pinnedStart }),
        }),
        choiceList(h, {
          label: "Last columns",
          isDisabled: isCompact,
          choices: PINNED_END,
          value: isCompact ? "none" : view.pinnedEnd,
          onPick: (pinnedEnd) => change({ pinnedEnd }),
        }),
      );
    }
    case "grouping": {
      return padded.children(
        choiceList(h, {
          label: "Grouping",
          isLabelHidden: true,
          choices: GROUPINGS,
          value: view.grouping,
          onPick: (grouping) => change({ grouping }),
        }),
      );
    }
  }
};

const sectionLabel = (section: ViewSection) =>
  SECTIONS.find(({ value }) => value === section)?.label ?? "";

const TRIGGER = {
  label: "View options",
  variant: "ghost",
  size: "sm",
} as const;

export const viewOptionsButton = (h: Html.H<Message>, model: Model) => {
  const endContent = Icon(h, { icon: "chevronDown", size: "sm" });
  if (model.isCompact)
    return Button(h, {
      ...TRIGGER,
      endContent,
      onPress: Message.OpenedLayer({ layer: "view" }),
    }).attr("aria-haspopup", "dialog");
  return Popover(h, {
    key: "view-options",
    label: "View options",
    width: 660,
    padding: 0,
    props: { open: model.layer === "view", side: "bottom", align: "end" },
    onEmit: {
      RequestedOpen: () => Message.OpenedLayer({ layer: "view" }),
      RequestedClose: () => Message.OpenedLayer({ layer: null }),
      Settled: () => undefined,
    },
    view: ({ trigger }) =>
      Button(h, {
        ...TRIGGER,
        endContent,
        element: trigger({ element: h.button }),
      }),
    content: HStack(h, { xstyle: styles.popover }).children(
      Section(
        h,
        {
          variant: "transparent",
          padding: 1,
          dividers: ["end"],
          xstyle: styles.rail,
        },
        VStack(h, { gap: 1 }).children(
          SECTIONS.map(({ value, label, icon }) =>
            Button(h, {
              label,
              variant: value === model.viewSection ? "secondary" : "ghost",
              icon: Icon(h, { icon, size: "sm" }),
              xstyle: styles.railItem,
              onPress: Message.PickedSection({ section: value }),
            })
              .attr(
                "aria-current",
                value === model.viewSection ? "true" : undefined,
              )
              .key(value),
          ),
        ),
      ),
      VStack(h, {
        xstyle: [stackItem({ size: "fill" }), styles.pane],
      }).children(
        VStack(h, { padding: 4, paddingBlockEnd: 3 }).children(
          Heading(h, { level: 3 }).children(sectionLabel(model.viewSection)),
        ),
        sectionBody(h, model),
      ),
    ),
  });
};

/** The same options on a phone, where the rail is a row of tabs. */
export const viewOptionsSheet = (h: Html.H<Message>, model: Model) =>
  BottomSheet(
    h,
    {
      key: "view-sheet",
      label: "View options",
      height: "tall",
      padding: 0,
      props: { open: model.isCompact && model.layer === "view" },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => Message.OpenedLayer({ layer: null }),
        Settled: () => undefined,
        Snapped: () => undefined,
      },
    },
    () =>
      VStack(h).children(
        SectionTabs(
          h,
          {
            "aria-label": "View options",
            hasDivider: true,
            xstyle: styles.tabs,
            props: { value: model.viewSection },
            onEmit: {
              Selected: ({ value }) =>
                Message.PickedSection({ section: value }),
            },
          },
          SECTIONS.map(({ value, label, icon }) => ({
            value,
            label,
            icon: Icon(h, { icon, size: "sm" }),
          })),
        ),
        VStack(h, { paddingBlockStart: 3 })
          .attr("role", "tabpanel")
          .attr("aria-label", sectionLabel(model.viewSection))
          .children(sectionBody(h, model)),
      ),
  );
