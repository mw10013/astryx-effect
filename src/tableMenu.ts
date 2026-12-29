// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The menu a right click opens on a `Table`'s heading or row, from Astryx
 * 0.7.35 `Table/tableContextMenu.tsx`. The kit's `contextTrigger` is a `<div>`,
 * so the rows share one menu around the table, and `tableBehavior.ts` says
 * which row it is for.
 */

import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitMenu from "effect/ui/kit/Menu";
import * as Positioning from "effect/ui/kit/Positioning";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { contextMenuLayer } from "./ContextMenu.ts";
import type { Glyph } from "./glyph.ts";
import type { IconName, NamespacedIconName } from "./icons.ts";
import { type ElementOf, layerGutter } from "./internal.ts";
import type { DropdownMenuOption } from "./menuRows.ts";
import { scopeReads } from "./scope.ts";

/** The gutter the kit keeps when it is given none. */
const KIT_GUTTER = 5;

/** One action of a heading's or a row's context menu. */
export interface TableContextAction<M> {
  readonly id: string;
  readonly label: string;
  /** The message picking it sends. */
  readonly onSelect: M;
  readonly icon?: Glyph | IconName | NamespacedIconName | undefined;
  readonly isDisabled?: boolean | undefined;
  /** Actions of one group stay together, with a line between groups. */
  readonly group?: string | undefined;
  /** Shows a check in place of the icon. */
  readonly isChecked?: boolean | undefined;
  readonly variant?: "default" | "destructive" | undefined;
}

const MenuItem = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  disabled: Schema.Boolean,
});

const MenuMessage = UiSchema.TaggedEnum({
  Opened: {},
  Closed: {},
  ChangedActions: {},
  Picked: { value: Schema.String },
});

const HeldMenu = Html.component({
  name: "AstryxTableMenu",
  props: Schema.Struct({
    items: Schema.Array(MenuItem),
    /** What the menu goes against in place of the pointer. */
    anchor: Schema.NullOr(Positioning.Rect),
  }),
  model: Schema.Struct({ isOpen: Schema.Boolean }),
  message: MenuMessage,
  events: UiSchema.TaggedEnum({ Picked: { value: Schema.String } }),
  reads: scopeReads,
  restore: false,
}).make({
  init: () => ({ isOpen: false }),
  onPropsChange: () => MenuMessage.ChangedActions(),
  update: {
    Opened: () => ({ isOpen: true }),
    Closed: () => ({ isOpen: false }),
    // The row it was for is gone.
    ChangedActions: ({ model, props }) =>
      props.items.length === 0 ? { isOpen: false } : model,
    Picked: ($, { value }) => $.emit({ _tag: "Picked", value }),
  },
  parts: (p, { isOpen }) =>
    p.child(KitMenu.Menu, {
      props: {
        open: isOpen,
        items: p.props.items,
        anchor: p.props.anchor ?? undefined,
        collisionPadding: layerGutter(p.reads.scope, KIT_GUTTER),
      },
      onEmit: {
        RequestedOpen: () => MenuMessage.Opened(),
        RequestedClose: () => MenuMessage.Closed(),
        Picked: ({ value }) => MenuMessage.Picked({ value }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      parts: (menu) => menu,
    }),
});

const menuRowsOf = <M>(actions: readonly TableContextAction<M>[]) =>
  [...Map.groupBy(actions, ({ group }) => group).values()].flatMap(
    (group, index): readonly DropdownMenuOption<M>[] => [
      ...(index === 0 ? [] : [{ type: "divider" } as const]),
      ...group.map(({ id, icon, isChecked, variant }) => ({
        value: id,
        variant,
        icon: isChecked === true ? ("check" as const) : icon,
      })),
    ],
  );

/**
 * Wraps an area that opens a menu of `actions`. `view` puts `trigger` on the
 * area and `layer`, the menu, somewhere inside it.
 */
export const TableContextMenu = <M, R>(
  h: Html.H<M>,
  options: {
    readonly key: string;
    readonly label: string;
    readonly actions: readonly TableContextAction<M>[];
    readonly anchor?: Positioning.Rect | null | undefined;
    readonly view: (menu: {
      readonly trigger: (area: ElementOf<M, "div">) => ElementOf<M, "div">;
      readonly layer: View.Input<M>;
    }) => View.Content<M, R>;
  },
) => {
  const { key, label, actions, view } = options;
  const items = actions.map(({ id, isDisabled, ...action }) => ({
    value: id,
    label: action.label,
    disabled: isDisabled === true,
  }));
  return HeldMenu(h, {
    key,
    props: { items, anchor: options.anchor ?? null },
    onEmit: {
      Picked: ({ value }) => actions.find(({ id }) => id === value)?.onSelect,
    },
    view: (menu) =>
      view({
        trigger: (area) => menu.contextTrigger(area).attr("tabindex", "-1"),
        layer: contextMenuLayer(h, menu, {
          items,
          rows: menuRowsOf(actions),
          label,
        }),
      }),
  });
};
