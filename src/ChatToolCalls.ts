// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatToolCalls`, its look ported from Astryx 0.7.35
 * `Chat/ChatToolCalls.tsx`: one tool call as a row, or several under a header
 * that shows the latest and opens to all. The styles are copied, since Astryx
 * keeps them private.
 *
 * The header, and each row with a `resultDetail`, is the trigger of the kit's
 * `Collapsible`, a `<button>` where Astryx has a `<div role="button">`. The
 * group is open as `isExpanded` says when the app passes it; otherwise it
 * holds that itself, as each row always does.
 *
 * A row's height animates as it opens, as the group's does; Astryx's row does
 * not. A row without a `key` is known by its place, where Astryx makes a key
 * from its fields, so that a row stays open when its status changes.
 *
 * Left out: a call's `data`, which nothing draws.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Badge } from "./Badge.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Spinner } from "./Spinner.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';

// Copied from Astryx 0.7.35 `Chat/ChatToolCalls.tsx`, but `held`, `trigger`
// and `panel`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    maxWidth: "100%",
    marginBlockStart: spacingVars["--spacing-2"],
  },
  held: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  trigger: {
    boxSizing: "border-box",
    textAlign: "start",
    cursor: "pointer",
  },
  panel: {
    overflow: "hidden",
    height: {
      default: "var(--collapsible-panel-height)",
      ":is([data-starting-style], [data-ending-style])": 0,
    },
    transitionProperty: "height",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  // The rows' hover fill reaches past the text by this much, and the panel
  // clips at its edge.
  groupPanel: {
    paddingInline: spacingVars["--spacing-1"],
    marginInline: `calc(-1 * ${spacingVars["--spacing-1"]})`,
  },
  list: {
    display: "flex",
    flexDirection: "column",
  },
  groupIcon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "16px",
    height: "16px",
    color: colorVars["--color-text-secondary"],
  },
  groupLabel: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontFamily: typographyVars["--font-family-body"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: colorVars["--color-text-secondary"],
  },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "14px",
    height: "14px",
    color: colorVars["--color-text-secondary"],
  },
  chevronAtEnd: {
    marginInlineStart: "auto",
  },
  chevronGlyph: {
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronOpen: {
    transform: "rotate(180deg)",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1-5"],
    minHeight: "24px",
    paddingBlock: spacingVars["--spacing-0-5"],
  },
  rowPressable: {
    borderRadius: radiusVars["--radius-element"],
    paddingInline: spacingVars["--spacing-1"],
    marginInline: `calc(-1 * ${spacingVars["--spacing-1"]})`,
    backgroundColor: {
      default: null,
      "@media (hover: hover)": {
        default: null,
        [HOVER]: colorVars["--color-overlay-hover"],
      },
    },
  },
  rowRingInset: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  status: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "16px",
    height: "16px",
    borderRadius: radiusVars["--radius-full"],
  },
  name: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontFamily: typographyVars["--font-family-code"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    flexShrink: 1,
    minWidth: "4ch",
  },
  target: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontFamily: typographyVars["--font-family-body"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    flexShrink: 10,
    minWidth: 0,
  },
  duration: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontFamily: typographyVars["--font-family-body"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  node: {
    flexShrink: 0,
  },
  stats: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontFamily: typographyVars["--font-family-body"],
    color: colorVars["--color-text-secondary"],
    flexShrink: 0,
  },
  additions: {
    color: colorVars["--color-text-success"],
  },
  deletions: {
    color: colorVars["--color-text-error"],
  },
  detail: {
    paddingInlineStart: `calc(16px + ${spacingVars["--spacing-1-5"]})`,
    paddingBlockEnd: spacingVars["--spacing-2"],
  },
  count: {
    // Holds the hidden text's absolute box.
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-0-5"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontFamily: typographyVars["--font-family-body"],
    color: colorVars["--color-text-secondary"],
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.35 `Chat/ChatToolCalls.tsx`: its status colors.
const statusStyles = stylex.create({
  pending: { color: colorVars["--color-text-disabled"] },
  running: { color: colorVars["--color-accent"] },
  complete: { color: colorVars["--color-icon-success"] },
  error: { color: colorVars["--color-icon-error"] },
});

export type ChatToolCallStatus = keyof typeof statusStyles;

const STATUS_LABELS: Readonly<Record<ChatToolCallStatus, string>> = {
  pending: "Pending",
  running: "Running",
  complete: "Complete",
  error: "Failed",
};

export interface ChatToolCallItem<M, R = never> {
  /** The tool's name. */
  readonly name: string;
  /** `complete` by default. */
  readonly status?: ChatToolCallStatus | undefined;
  /** What the tool acts on, such as a file or a command. */
  readonly target?: string | undefined;
  /** How long it took, such as `1.2s`; drawn once it is complete. */
  readonly duration?: string | undefined;
  /** Where it ran, as a badge. */
  readonly node?: string | undefined;
  readonly additions?: number | undefined;
  readonly deletions?: number | undefined;
  /** Drawn after the additions and deletions. */
  readonly stats?: View.Input<M, R> | undefined;
  /** Why an `error` call failed, for a screen reader and the icon's tooltip. */
  readonly errorMessage?: string | undefined;
  /** Its own among the calls; its place by default. */
  readonly key?: string | undefined;
  /** What the call returned, such as a `CodeBlock`; the row then opens to it. */
  readonly resultDetail?: View.Input<M, R> | undefined;
}

export interface ChatToolCallsProps<M, R = never> {
  /** Two groups under one parent each need one. */
  readonly key?: string | undefined;
  /** In the order they were made. */
  readonly calls: readonly ChatToolCallItem<M, R>[];
  /** The open group's header; the count of calls by default. */
  readonly label?: string | undefined;
  /** Whether the group is open. Without it, the group holds this itself. */
  readonly isExpanded?: boolean | undefined;
  /** Whether a group without `isExpanded` starts open. */
  readonly defaultIsExpanded?: boolean | undefined;
  /** Returns the message for a press on the header, or `undefined`. */
  readonly onExpandedChange?:
    | ((isExpanded: boolean) => M | undefined)
    | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatToolCallsOmittedProps = {} satisfies OmittedProps;

const Toggled = UiSchema.TaggedEnum({ Toggled: { open: Schema.Boolean } });

/** The kit's `Collapsible`, holding `open` while the caller leaves it out. */
const HeldCollapsible = Html.component({
  name: "AstryxChatToolCallsCollapsible",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
  }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Toggled,
  events: Toggled,
  restore: false,
}).make({
  init: ({ props }) => ({ open: props.open ?? props.defaultOpen }),
  update: {
    Toggled: ($, { open }) =>
      $.evolve({ open }).emit(Toggled.Toggled({ open })),
  },
  parts: (p, model) =>
    p.child(KitCollapsible.Collapsible, {
      props: { open: p.props.open ?? model.open, keepMounted: true },
      onEmit: {
        Toggled: ({ open }) => Toggled.Toggled({ open }),
        Settled: () => undefined,
      },
      parts: (collapsible) => collapsible,
    }),
});

const cutText = <M>(h: Html.H<M>, text: string, style: stylex.StyleXStyles) => {
  const dir = cutTextDirection(text);
  return withStyleX(elementOf(h, "span"), [
    style,
    dir !== undefined && truncatedTextStyles.pageAlign,
  ])
    .attr("dir", dir)
    .children(text);
};

const chevron = <M>(h: Html.H<M>, isOpen: boolean, isAtEnd: boolean) =>
  withStyleX(elementOf(h, "span"), [
    styles.chevron,
    isAtEnd && styles.chevronAtEnd,
  ]).children(
    Icon(h, {
      icon: "chevronDown",
      size: "xsm",
      xstyle: [styles.chevronGlyph, isOpen && styles.chevronOpen],
    }),
  );

const statusIcon = <M, R>(
  h: Html.H<M>,
  { status = "complete", errorMessage }: ChatToolCallItem<M, R>,
) =>
  withStyleX(elementOf(h, "span"), [styles.status, statusStyles[status]])
    .attr("title", status === "error" ? errorMessage : undefined)
    .children(
      status === "running" || status === "pending"
        ? Spinner(h, { size: "sm", shade: "subtle" }).attr(
            "aria-hidden",
            "true",
          )
        : Icon(h, {
            icon: status === "error" ? "error" : "success",
            size: "xsm",
          }),
      VisuallyHidden(h).children(
        status === "error" && errorMessage !== undefined
          ? `Error: ${errorMessage}`
          : STATUS_LABELS[status],
      ),
    );

const rowContent = <M, R>(h: Html.H<M>, call: ChatToolCallItem<M, R>) => {
  const { node, target, additions, deletions, stats, duration } = call;
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);
  return [
    statusIcon(h, call),
    cutText(h, call.name, styles.name),
    node !== undefined && Badge(h, { label: node, xstyle: styles.node }),
    target !== undefined && cutText(h, target, styles.target),
    (additions !== undefined ||
      deletions !== undefined ||
      isRenderable(stats)) &&
      span(styles.stats).children(
        additions !== undefined &&
          span(styles.additions).children(`+${String(additions)}`),
        deletions !== undefined &&
          span(styles.deletions).children(`-${String(deletions)}`),
        stats,
      ),
    duration !== undefined &&
      (call.status ?? "complete") === "complete" &&
      span(styles.duration).children(duration),
  ];
};

const callRow = <M, R>(
  h: Html.H<M>,
  call: ChatToolCallItem<M, R>,
  key: string,
  isInGroup: boolean,
) => {
  if (!isRenderable(call.resultDetail))
    return withStyleX(elementOf(h, "div"), styles.row)
      .key(key)
      .children(rowContent(h, call));
  return HeldCollapsible(h, {
    key,
    props: { defaultOpen: false },
    view: ({ trigger, panel, open }) =>
      withStyleX(elementOf(h, "div"), styles.held).children(
        trigger(
          withStyleX(elementOf(h, "button"), [
            focusOutlineStyles.focusVisible,
            styles.trigger,
            styles.row,
            styles.rowPressable,
            isInGroup && styles.rowRingInset,
          ]),
        ).children(rowContent(h, call), chevron(h, open, true)),
        panel(withStyleX(elementOf(h, "div"), styles.panel))?.children(
          withStyleX(elementOf(h, "div"), styles.detail).children(
            call.resultDetail,
          ),
        ),
      ),
  });
};

const groupHeader = <M, R>(
  h: Html.H<M>,
  props: ChatToolCallsProps<M, R>,
  latest: ChatToolCallItem<M, R>,
  isOpen: boolean,
) => {
  const count = String(props.calls.length);
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);
  const wrench = (size: "xsm" | "sm") => Icon(h, { icon: "wrench", size });
  return [
    ...(isOpen
      ? [
          span(styles.groupIcon).children(wrench("sm")),
          span(styles.groupLabel).children(
            props.label ?? `${count} tool calls`,
          ),
        ]
      : [
          statusIcon(h, latest),
          cutText(h, latest.name, styles.name),
          latest.target !== undefined &&
            cutText(h, latest.target, styles.target),
        ]),
    span(styles.count).children(
      !isOpen && wrench("xsm"),
      !isOpen && count,
      !isOpen && VisuallyHidden(h).children(" tool calls"),
    ),
    chevron(h, isOpen, false),
  ];
};

/**
 * The tools a message called, from the list a model's API returns. Returns the
 * root's builder, or `null` without a call.
 */
export const ChatToolCalls = <M, R = never>(
  h: Html.H<M>,
  props: ChatToolCallsProps<M, R>,
): ElementOf<M, "div", R> | null => {
  const { calls, isExpanded, onExpandedChange } = props;
  const latest = calls.at(-1);
  if (latest === undefined) return null;
  const key = props.key ?? "tool-calls";
  const rows = (isInGroup: boolean) =>
    calls.map((call, index) =>
      callRow(h, call, `${key}:${call.key ?? `#${String(index)}`}`, isInGroup),
    );
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "chat-tool-calls", {}),
    [styles.root, props.xstyle],
  ).children(
    calls.length === 1
      ? rows(false)
      : HeldCollapsible(h, {
          key,
          props: {
            open: isExpanded,
            defaultOpen: props.defaultIsExpanded === true,
          },
          onEmit: { Toggled: ({ open }) => onExpandedChange?.(open) },
          view: ({ trigger, panel, open }) =>
            withStyleX(elementOf(h, "div"), styles.held).children(
              trigger(
                withStyleX(elementOf(h, "button"), [
                  focusOutlineStyles.focusVisible,
                  styles.trigger,
                  styles.row,
                ]),
              ).children(groupHeader(h, props, latest, open)),
              panel(
                withStyleX(elementOf(h, "div"), [
                  styles.panel,
                  styles.groupPanel,
                ]),
              )?.children(
                withStyleX(elementOf(h, "div"), styles.list).children(
                  rows(true),
                ),
              ),
            ),
        }),
  );
};
