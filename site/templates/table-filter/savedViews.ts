/** The saved views: the row that applies one, and the form that names one. */

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { Dialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { ToggleButton } from "astryx-effect/ToggleButton.ts";
import { Token } from "astryx-effect/Token.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Option from "effect/Option";
import * as Html from "effect/ui/html/Html";
import { Bookmark as BookmarkSvg, Pencil as PencilSvg } from "lucide-static";

import { chipStyles } from "./look.ts";
import {
  activeViewOf,
  ALL_COLUMNS,
  type Choice,
  DENSITIES,
  filterText,
  GROUPINGS,
  Message,
  type Model,
  PINNED_END,
  PINNED_START,
  type SavedView,
} from "./model.ts";

const Bookmark = svg(BookmarkSvg);
const FilledBookmark = svg(
  BookmarkSvg.replace('fill="none"', 'fill="currentColor"'),
);
const Pencil = svg(PencilSvg);

const styles = stylex.create({
  label: { flexShrink: 0 },
  chips: {
    minWidth: 0,
    overflowX: "auto",
    overflowY: "hidden",
    overscrollBehaviorInline: "contain",
    scrollbarWidth: "none",
  },
  chip: { flexShrink: 0 },
  token: { minWidth: 0, maxWidth: "100%" },
});

/** Shows the row of saved views; the focus rests here when a view goes. */
export const SavedViewsButton = Html.ref("TableFilter.savedViews", "button");

export const savedViewsToggle = (h: Html.H<Message>, isOn: boolean) =>
  Tooltip(h, {
    key: "saved-views",
    content: "Saved views",
    view: ({ trigger }) =>
      ToggleButton(h, {
        label: "Saved views",
        size: "sm",
        isIconOnly: true,
        icon: Icon(h, { icon: Bookmark, size: "sm" }),
        pressedIcon: Icon(h, { icon: FilledBookmark, size: "sm" }),
        tooltip: trigger,
        props: { pressed: isOn },
        onToggle: ({ pressed }) =>
          Message.ShowedBar({ bar: pressed ? "views" : "filters" }),
        element: h.button.ref(SavedViewsButton),
      }),
  });

export const savedViewsBar = (h: Html.H<Message>, model: Model) => {
  const { activeViewId, savedViews } = model;
  const chip = (id: string | null, name: string) => {
    const isOn = id === activeViewId;
    return ToggleButton(h, {
      label: name,
      size: "sm",
      icon: id === null ? undefined : Icon(h, { icon: Bookmark, size: "sm" }),
      xstyle: [chipStyles.chrome, !isOn && chipStyles.off],
      props: { pressed: isOn },
      onToggle: ({ pressed }) =>
        Message.AppliedView({ id: pressed ? id : null }),
    }).key(id ?? "all");
  };
  return HStack(h, { gap: 2, vAlign: "center", minHeight: 32 })
    .attrs({ role: "group", "aria-label": "Saved views" })
    .children(
      Text(h, { type: "label", xstyle: styles.label }).children("Saved views:"),
      HStack(h, { gap: 2, vAlign: "center", xstyle: styles.chips }).children(
        chip(null, "All"),
        savedViews.map(({ id, name }) => chip(id, name)),
        activeViewId !== null &&
          Tooltip(h, {
            key: "edit-view",
            content: "Edit saved view",
            view: ({ trigger }) =>
              IconButton(h, {
                label: "Edit saved view",
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon: Pencil, size: "sm" }),
                xstyle: styles.chip,
                tooltip: trigger,
                onPress: Message.OpenedViewForm({ kind: "edit" }),
              }),
          }),
      ),
    );
};

const labelIn = <V extends string>(choices: readonly Choice<V>[], value: V) =>
  choices.find((choice) => choice.value === value)?.label ?? value;

const summary = (
  h: Html.H<Message>,
  { filters, view }: Pick<SavedView, "filters" | "view">,
) => {
  const text = (value: string) => Text(h, { type: "body" }).children(value);
  return VStack(h, { gap: 1 }).children(
    Text(h, { type: "label" }).children("This view saves"),
    MetadataList(
      h,
      { columns: "single", label: { position: "start", width: 104 } },
      [
        {
          label: "Filters",
          children:
            filters.length === 0
              ? text("None")
              : HStack(h, { gap: 1, wrap: "wrap" }).children(
                  filters.map((filter) =>
                    Token(h, {
                      label: filterText(filter),
                      size: "sm",
                      xstyle: styles.token,
                    }),
                  ),
                ),
        },
        {
          label: "Columns",
          children: text(
            `${String(view.columns.length)} of ${String(ALL_COLUMNS.length)}`,
          ),
        },
        { label: "Density", children: text(labelIn(DENSITIES, view.density)) },
        {
          label: "Grouping",
          children: text(labelIn(GROUPINGS, view.grouping)),
        },
        {
          label: "Frozen start",
          children: text(labelIn(PINNED_START, view.pinnedStart)),
        },
        {
          label: "Frozen end",
          children: text(labelIn(PINNED_END, view.pinnedEnd)),
        },
      ],
    ),
  );
};

const FORM_TEXT = {
  create: {
    title: "Create new saved view",
    subtitle:
      "Captures the filters and the table configuration as they are now.",
  },
  edit: {
    title: "Edit saved view",
    subtitle:
      "Renaming only. The configuration is what was captured when the view was saved.",
  },
};

/** A dialog, and on a phone a sheet, with the name typed so far kept. */
export const savedViewForm = (h: Html.H<Message>, model: Model) => {
  const { viewForm, isCompact } = model;
  const kind = viewForm?.kind ?? "create";
  const name = viewForm?.name ?? "";
  const { title, subtitle } = FORM_TEXT[kind];
  const saved =
    kind === "edit"
      ? Option.getOrElse(activeViewOf(model), () => model)
      : model;
  const submit = Button(h, {
    label: kind === "edit" ? "Save" : "Create",
    variant: "primary",
    props: { disabled: name.trim() === "", type: "submit" },
  });
  const form = h.form
    .on("submit", Message.SubmittedViewForm(), { preventDefault: true })
    .children(
      VStack(h, { gap: 4 }).children(
        TextInput(h, {
          key: "name",
          label: "Name",
          props: { value: name },
          onUpdate: ({ value }) => Message.NamedView({ name: value }),
        }),
        summary(h, saved),
        HStack(h, {
          gap: 2,
          hAlign: kind === "edit" ? "between" : "end",
        }).children(
          kind === "edit" &&
            Button(h, {
              label: "Delete",
              variant: "destructive",
              onPress: Message.PressedDeleteView(),
            }),
          submit,
        ),
      ),
    );
  // A stray press or swipe must not lose a name half typed.
  const props = { open: viewForm !== null, disablePointerDismissal: true };
  return isCompact
    ? BottomSheet(
        h,
        {
          key: "view-form-sheet",
          label: title,
          height: "tall",
          props,
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: ({ reason }) =>
              reason === "swipe" ? undefined : Message.ClosedViewForm(),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
        },
        () =>
          VStack(h, { gap: 4 }).children(
            HStack(h, { gap: 2 }).children(
              VStack(h, {
                gap: 1,
                xstyle: stackItem({ size: "fill" }),
              }).children(
                Heading(h, { level: 3 }).children(title),
                Text(h, { type: "supporting", color: "secondary" }).children(
                  subtitle,
                ),
              ),
              IconButton(h, {
                label: `Close ${title.toLowerCase()}`,
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon: "close", size: "sm" }),
                onPress: Message.ClosedViewForm(),
              }),
            ),
            form,
          ),
      )
    : Dialog(
        h,
        {
          key: "view-form",
          width: 400,
          props,
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => Message.ClosedViewForm(),
            Settled: () => undefined,
          },
        },
        (dialog) =>
          Layout(h, {
            header: DialogHeader(h, dialog, { title, subtitle }),
            content: LayoutContent(h, { padding: 4 }).children(form),
          }),
      );
};
