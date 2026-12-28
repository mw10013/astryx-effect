// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The parts of `Pagination` that hold state or are a control of their own:
 * the page box, the dots and the announcement, with the look of Astryx
 * 0.7.35 `Pagination/Pagination.tsx`.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as RadioGroup from "effect/ui/kit/RadioGroup";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { elementOf, withStyleX, withThemeProps } from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { NumberInput } from "./NumberInput.ts";
import { scoped, scopeReads } from "./scope.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

const COARSE = "@media (pointer: coarse)";

// Copied from Astryx 0.7.35 `Pagination/Pagination.tsx`.
const styles = stylex.create({
  dotsContainer: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  dot: {
    position: "relative",
    width: spacingVars["--spacing-2"],
    height: spacingVars["--spacing-2"],
    borderWidth: 0,
    borderStyle: "none",
    padding: 0,
    borderRadius: "50%",
    backgroundColor: colorVars["--color-neutral"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  dotSm: {
    width: spacingVars["--spacing-1-5"],
    height: spacingVars["--spacing-1-5"],
  },
  dotActive: {
    backgroundColor: colorVars["--color-accent"],
  },
  dotDisabled: {
    cursor: "default",
    opacity: 0.5,
  },
  inputGroup: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    whiteSpace: "nowrap",
  },
  inputLabel: {
    color: colorVars["--color-text-secondary"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    userSelect: "none",
  },
  inputLabelSm: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
});

const touchStyles = stylex.create({
  dot: {
    "::after": {
      content: { default: null, [COARSE]: '""' },
      position: { default: null, [COARSE]: "absolute" },
      insetBlock: { default: null, [COARSE]: -18 },
      insetInline: { default: null, [COARSE]: -2 },
    },
  },
});

const ChangedNews = UiSchema.TaggedEnum({ ChangedNews: {} });

/** Announces `text` when it changes, not when it first draws. */
export const PageNews = Html.component({
  name: "AstryxPageNews",
  props: Schema.Struct({ text: Schema.String }),
  model: Schema.Struct({ first: Schema.NullOr(Schema.String) }),
  message: ChangedNews,
  restore: false,
}).make({
  init: ({ props }) => ({ first: props.text }),
  onPropsChange: () => ChangedNews.ChangedNews(),
  update: ($) =>
    $.model.first === $.props.text ? $.model : $.evolve({ first: () => null }),
  view: (h, { first }) =>
    VisuallyHidden(h, { as: "div" })
      .attr("aria-live", "polite")
      .children(first === null ? h.props.text : undefined),
});

/**
 * Reports a plain click on a link once the browser has followed it. Changing
 * the page during the click would move `href`, and the browser would follow
 * the moved one.
 */
export const FollowedLink = Mount.makeStream(
  "AstryxPagination.FollowedLink",
  {},
  (link: HTMLElement) =>
    Stream.fromEventListener<MouseEvent>(link, "click").pipe(
      Stream.filter(
        (click) =>
          !(click.ctrlKey || click.metaKey || click.shiftKey || click.altKey),
      ),
      Stream.mapEffect(() => Effect.sleep(1)),
    ),
);

const PageBoxMessage = UiSchema.TaggedEnum({
  ChangedPageBox: {},
  UpdatedPageBox: { value: Schema.NullOr(Schema.Number) },
  CommittedPageBox: { value: Schema.NullOr(Schema.Number) },
});

/**
 * The kit's field commits on blur, not on Enter. Effect UI gives a key to the
 * innermost handler only, here the field's, so a native listener reads it.
 */
const CommitOnEnter = Mount.makeStream(
  "AstryxPagination.CommitOnEnter",
  {},
  (box: HTMLElement) =>
    Stream.fromEventListener<KeyboardEvent>(box, "keydown").pipe(
      Stream.filter(({ key, isComposing }) => key === "Enter" && !isComposing),
      Stream.tap(() =>
        Effect.sync(() => {
          const input = box.querySelector("input");
          input?.blur();
          input?.focus();
        }),
      ),
      Stream.drain,
    ),
);

export const PageBox = Html.component({
  name: "AstryxPageBox",
  props: Schema.Struct({
    page: Schema.Number,
    totalPages: Schema.NullOr(Schema.Number),
    label: Schema.String,
    size: Schema.Literals(["sm", "md"]),
    isDisabled: Schema.Boolean,
  }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.Number) }),
  message: PageBoxMessage,
  events: UiSchema.TaggedEnum({ WentToPage: { page: Schema.Number } }),
  restore: false,
  reads: scopeReads,
}).make({
  init: ({ props }) => ({ value: props.page }),
  onPropsChange: (before, after) =>
    before.page === after.page ? undefined : PageBoxMessage.ChangedPageBox(),
  update: {
    ChangedPageBox: ($) => $.evolve({ value: () => $.props.page }),
    UpdatedPageBox: ($, { value }) => $.evolve({ value: () => value }),
    CommittedPageBox: ($, { value }) => {
      const { page } = $.props;
      const next = value === null ? page : Math.round(value);
      const settled = $.evolve({ value: () => page });
      return next === page
        ? settled
        : settled.emit({ _tag: "WentToPage", page: next });
    },
  },
  view: (own, { value }) => {
    const h = scoped(own);
    const { totalPages, label, size, isDisabled } = h.props;
    const text = (theme: string) =>
      withStyleX(withThemeProps(elementOf(h, "span"), theme, { size }), [
        styles.inputLabel,
        size === "sm" && styles.inputLabelSm,
      ]);
    return withStyleX(elementOf(h, "span"), styles.inputGroup)
      .onMount(CommitOnEnter())
      .children(
        text("pagination-input-label")
          .attr("aria-hidden", "true")
          .children(label),
        NumberInput(h, {
          label: "Go to page",
          isLabelHidden: true,
          size,
          width:
            size === "sm"
              ? sizeVars["--size-element-sm"]
              : sizeVars["--size-element-md"],
          props: {
            value,
            min: 1,
            max: totalPages ?? undefined,
            step: 1,
            format: { maximumFractionDigits: 0 },
            disabled: isDisabled || totalPages === null,
          },
          onEmit: {
            Updated: (event) =>
              PageBoxMessage.UpdatedPageBox({ value: event.value }),
            Committed: (event) =>
              PageBoxMessage.CommittedPageBox({ value: event.value }),
          },
        }),
        totalPages !== null &&
          text("pagination-input-total").children(
            `/ ${totalPages.toLocaleString(LOCALE)}`,
          ),
      );
  },
});

export const pageDots = <M>(
  h: Html.H<M>,
  props: {
    readonly key: string;
    readonly page: number;
    readonly totalPages: number;
    readonly size: "sm" | "md";
    readonly isDisabled: boolean;
    readonly onChange: (page: number) => M;
  },
) => {
  const { page, size, isDisabled } = props;
  const pages = Array.from({ length: props.totalPages }, (_, i) => i + 1);
  return RadioGroup.RadioGroup(h, {
    key: props.key,
    props: {
      value: String(page),
      items: pages.map((item) => ({ value: String(item) })),
      disabled: isDisabled,
    },
    onEmit: { Picked: ({ value }) => props.onChange(Number(value)) },
    view: (group) =>
      group
        .root(withStyleX(elementOf(h, "div"), styles.dotsContainer))
        .attr("aria-label", "Page indicators")
        .children(
          pages.map((item) => {
            const isActive = item === page;
            return group
              .radio({
                element: withStyleX(
                  withThemeProps(elementOf(h, "button"), "pagination-dot", {
                    active: isActive ? "active" : undefined,
                    size,
                  }),
                  [
                    focusOutlineStyles.focusVisible,
                    styles.dot,
                    !isDisabled && touchStyles.dot,
                    size === "sm" && styles.dotSm,
                    isActive && styles.dotActive,
                    isDisabled && styles.dotDisabled,
                  ],
                ),
                value: String(item),
              })
              .attr("aria-label", `Page ${item.toLocaleString(LOCALE)}`);
          }),
        ),
  });
};
