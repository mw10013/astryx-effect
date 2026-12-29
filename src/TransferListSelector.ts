// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TransferListSelector`: a field whose popup holds a `TransferList`.
 * It is `ComplexSelector`'s field over the kit's `Popover`, with the footer of
 * Astryx 0.7.35 `TransferList/TransferListSelector.tsx`.
 *
 * The caller owns the applied value. The port owns whether the popup shows and,
 * with `commitBehavior: "staged"`, the draft of the value, which only Apply
 * emits. Closing the popup, or a new applied value, drops the draft.
 */

import { borderVars, colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Types from "effect/Types";
import * as Html from "effect/ui/html/Html";
import * as KitPopover from "effect/ui/kit/Popover";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import {
  complexSelectorField,
  type ComplexSelectorLookProps,
  SELECTOR_POPOVER_PROPS,
} from "./ComplexSelector.ts";
import { HStack } from "./HStack.ts";
import {
  cssSize,
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { scopeReads } from "./scope.ts";
import {
  drawTransferList,
  HeldTransferList,
  TransferListBehaviorProps,
  TransferListEvents,
  type TransferListLookProps,
  transferOptions,
} from "./TransferList.ts";
import { sameValues } from "./transferMoves.ts";

const DEFAULT_WIDTH = "min(41rem, calc(100vw - 32px))";

// Copied from Astryx 0.7.35 `TransferList/TransferListSelector.tsx`.
const styles = stylex.create({
  content: (width: string) => ({
    width,
    maxWidth: width,
    padding: 0,
    overflow: "hidden",
    borderRadius: "inherit",
  }),
  contentCap: {
    maxInlineSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxInlineSize})`,
      `calc(${layerViewportInset.maxInlineSizeFallback})`,
    ),
    maxBlockSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxBlockSize})`,
      `calc(${layerViewportInset.maxBlockSizeFallback})`,
    ),
  },
  surface: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    minHeight: 0,
    maxHeight: "inherit",
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
    minWidth: 0,
    minHeight: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
  },
  listBusy: {
    cursor: "progress",
  },
  footer: {
    flexShrink: 0,
    borderBlockStartWidth: borderVars["--border-width"],
    borderBlockStartStyle: "solid",
    borderBlockStartColor: colorVars["--color-border"],
    backgroundColor: colorVars["--color-background-surface"],
  },
});

const popoverFields = {
  /** The side of the field the popup opens on; `bottom` by default. */
  side: KitPopover.PopoverProps.fields.side,
  /** `start` by default. */
  align: KitPopover.PopoverProps.fields.align,
};

const SelectorMessage = UiSchema.TaggedEnum({
  RequestedOpenSelector: {},
  RequestedCloseSelector: {},
  UpdatedList: { value: Schema.Array(Schema.String) },
  PressedApply: {},
  ChangedApplied: {},
});

const HeldTransferListSelector = Html.component({
  name: "AstryxTransferListSelector",
  props: Schema.Struct({
    ...popoverFields,
    list: HeldTransferList.props,
    isStaged: Schema.Boolean,
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    draft: Schema.NullOr(Schema.Array(Schema.String)),
  }),
  message: SelectorMessage,
  events: TransferListEvents,
  reads: scopeReads,
  restore: false,
}).make({
  init: () => ({ open: false, draft: null }),
  onPropsChange: (props, previous) =>
    props.list.disabled === true && previous.list.disabled !== true
      ? SelectorMessage.RequestedCloseSelector()
      : props.isStaged === previous.isStaged &&
          sameValues(props.list.value, previous.list.value)
        ? undefined
        : SelectorMessage.ChangedApplied(),
  update: {
    RequestedOpenSelector: ($) =>
      $.evolve({ open: $.props.list.disabled !== true }),
    RequestedCloseSelector: ($) => $.set({ open: false, draft: null }),
    ChangedApplied: ($) => $.evolve({ draft: null }),
    UpdatedList: ($, { value }) =>
      $.props.isStaged
        ? $.evolve({ draft: () => value })
        : $.emit(TransferListEvents.Updated({ value })),
    PressedApply: ($) => {
      const { draft } = $.model;
      if ($.props.list.busy === true) return $.model;
      const closed = $.set({ open: false, draft: null });
      return draft === null || sameValues(draft, $.props.list.value)
        ? closed
        : closed.emit(TransferListEvents.Updated({ value: draft }));
    },
  },
  parts: (p, model) => {
    const { list, side, align } = p.props;
    const boxId = p.id("box");
    return p.child(KitPopover.Popover, {
      props: {
        ...SELECTOR_POPOVER_PROPS,
        collisionPadding: layerGutter(p.reads.scope),
        ...(side !== undefined && { side }),
        ...(align !== undefined && { align }),
        anchor: boxId,
        open: model.open,
      },
      onEmit: {
        RequestedOpen: () => SelectorMessage.RequestedOpenSelector(),
        RequestedClose: () => SelectorMessage.RequestedCloseSelector(),
        Settled: () => undefined,
      },
      parts: (popover) =>
        p.child(HeldTransferList, {
          props: {
            ...list,
            value: model.draft ?? list.value,
            isHidden: !model.open,
          },
          onEmit: ({ value }) => SelectorMessage.UpdatedList({ value }),
          parts: (transferList) => ({
            boxId,
            popover,
            list: transferList,
            cancel: p.part("button", (b) =>
              b
                .attr("type", "button")
                .on("click", SelectorMessage.RequestedCloseSelector()),
            ),
            apply: p.part("button", (b) =>
              b
                .attr("type", "button")
                .on("click", SelectorMessage.PressedApply()),
            ),
          }),
        }),
    });
  },
});

export type TransferListSelectorCommitBehavior = "immediate" | "staged";

/** The props that draw the selector, with Astryx's names and values. */
export interface TransferListSelectorLookProps<M, R = never>
  extends
    Omit<
      ComplexSelectorLookProps<M, R>,
      | "content"
      | "contentXstyle"
      | "disabledMessage"
      | "placeholder"
      | "renderTrigger"
      | "startIcon"
      | "variant"
    >,
    Omit<TransferListLookProps<M, R>, "xstyle"> {
  /**
   * `staged` keeps the changes in the popup until Apply; `immediate`, the
   * default, emits each one.
   */
  readonly commitBehavior?: TransferListSelectorCommitBehavior | undefined;
  /** "Apply" by default. */
  readonly applyLabel?: string | undefined;
  /** "Cancel" by default. */
  readonly cancelLabel?: string | undefined;
}

export const TransferListSelectorProps = Schema.Struct({
  ...TransferListBehaviorProps.fields,
  ...popoverFields,
  invalid: Schema.optional(Schema.Boolean),
});
export type TransferListSelectorProps = typeof TransferListSelectorProps.Type;

export type TransferListSelectorOptions<
  M,
  R = never,
> = TransferListSelectorLookProps<M, R> &
  View.Child.Options<
    Omit<TransferListSelectorProps, "busy">,
    TransferListEvents,
    M
  > & {
    /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
    readonly error?: string | undefined;
  };

export const TransferListSelectorOmittedProps = {
  value: { rule: "kit-owns-it", reason: "`props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The `Updated` event." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; the caller runs a command and passes `isLoading`.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "`props.disabled`." },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  reorderable: { rule: "kit-owns-it", reason: "`props.reorderable`." },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
} satisfies OmittedProps;

/** A field that opens a `TransferList` in a popup. */
export const TransferListSelector = <M, R = never>(
  h: Html.H<M>,
  options: TransferListSelectorOptions<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const { side, align, invalid, ...behavior } = options.props;
  const isBusy = options.isLoading === true;
  const isStaged = options.commitBehavior === "staged";
  const listProps = { ...behavior, busy: isBusy };
  const width = cssSize(options.width) ?? DEFAULT_WIDTH;
  return HeldTransferListSelector(h, {
    key: options.key,
    props: {
      side,
      align,
      isStaged,
      list: {
        ...listProps,
        hasSearch: options.hasSearch === true,
        options: transferOptions(options.options),
      },
    },
    onEmit: options.onEmit,
    view: ({ popover, list, cancel, apply, boxId }) =>
      complexSelectorField(
        h,
        popover,
        {
          ...options,
          width,
          triggerLabel:
            options.triggerLabel ??
            `${String(options.props.value.length)} selected`,
          props: { open: popover.open, disabled: behavior.disabled, invalid },
          onEmit: undefined,
          contentXstyle: [styles.content(width), styles.contentCap],
          content: withStyleX(elementOf(h, "div"), styles.surface)
            .attr("aria-busy", isBusy ? "true" : undefined)
            .children(
              withStyleX(elementOf(h, "div"), [
                styles.list,
                isBusy && styles.listBusy,
              ]).children(
                drawTransferList(
                  h,
                  list,
                  {
                    ...options,
                    isLabelHidden: true,
                    description: undefined,
                    xstyle: undefined,
                  },
                  listProps,
                ),
              ),
              isStaged &&
                HStack(h, {
                  gap: 2,
                  hAlign: "end",
                  padding: 3,
                  xstyle: styles.footer,
                }).children(
                  Button(h, {
                    label: options.cancelLabel ?? "Cancel",
                    variant: "ghost",
                    size: "sm",
                    element: cancel(elementOf(h, "button")),
                  }),
                  Button(h, {
                    label: options.applyLabel ?? "Apply",
                    variant: "primary",
                    size: "sm",
                    isLoading: isBusy,
                    element: apply(elementOf(h, "button")).attr(
                      "aria-disabled",
                      isBusy ? "true" : undefined,
                    ),
                  }),
                ),
            ),
        },
        boxId,
      ),
  });
};
