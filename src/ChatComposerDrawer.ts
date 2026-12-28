// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatComposerDrawer`, its look ported from Astryx 0.7.35
 * `Chat/ChatComposerDrawer.tsx`: a tray that shows above a composer, such as
 * for the files a message will carry. With a `count` a bar folds it. The styles
 * are copied, since Astryx keeps them private.
 *
 * The bar is the trigger of the kit's `Collapsible`, a `<button>` where Astryx
 * has a `<div role="button">`, and at least 24px high, where Astryx's is 20.
 * The drawer is folded as `isCollapsed` says when the app passes it; otherwise
 * it holds that itself.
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
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Badge } from "./Badge.ts";
import { HeldCollapsible } from "./heldCollapsible.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// The corner `ChatComposer` sets on its root, which a theme can replace.
const COMPOSER_RADIUS = `var(--_chat-composer-radius, ${radiusVars["--radius-chat"]})`;
const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";

// Copied from Astryx 0.7.35 `Chat/ChatComposerDrawer.tsx`, adapted to the kit's
// `Collapsible`, whose panel animates its height.
const styles = stylex.create({
  root: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    paddingInline: spacingVars["--spacing-4"],
    paddingBlockStart: spacingVars["--spacing-3"],
    // It goes under the composer by one corner.
    paddingBlockEnd: `calc(${spacingVars["--spacing-3"]} + ${COMPOSER_RADIUS})`,
    marginBlockEnd: `calc(-1 * ${COMPOSER_RADIUS})`,
    backgroundColor: colorVars["--color-background-surface"],
    backgroundImage: `linear-gradient(${colorVars["--color-background-muted"]}, ${colorVars["--color-background-muted"]})`,
    borderStartStartRadius: COMPOSER_RADIUS,
    borderStartEndRadius: COMPOSER_RADIUS,
  },
  toggle: {
    position: "relative",
    display: "grid",
    gridTemplateColumns: "1fr",
    alignItems: "center",
    height: spacingVars["--spacing-5"],
    paddingInline: spacingVars["--spacing-4"],
    marginInline: `calc(-1 * ${spacingVars["--spacing-4"]})`,
    cursor: "pointer",
    userSelect: "none",
    textAlign: "start",
    "::before": {
      content: "''",
      position: "absolute",
      insetInline: 0,
      insetBlock: "-2px",
    },
  },
  toggleContent: {
    gridRow: 1,
    gridColumn: 1,
    justifySelf: "start",
    display: "inline-flex",
    alignItems: "center",
    pointerEvents: "none",
    height: spacingVars["--spacing-5"],
    gap: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-full"],
    opacity: 1,
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      [REDUCED_MOTION]: "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  label: {
    color: {
      default: colorVars["--color-text-secondary"],
      [stylex.when.ancestor(":hover")]: {
        default: null,
        "@media (hover: hover)": colorVars["--color-text-primary"],
      },
    },
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: spacingVars["--spacing-5"],
    transitionProperty: "color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  handle: {
    gridRow: 1,
    gridColumn: 1,
    justifySelf: "center",
    alignSelf: "start",
    width: spacingVars["--spacing-5"],
    height: spacingVars["--spacing-0-5"],
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: {
      default: colorVars["--color-icon-secondary"],
      [stylex.when.ancestor(":hover")]: {
        default: null,
        "@media (hover: hover)": colorVars["--color-icon-primary"],
      },
    },
    opacity: 1,
    transitionProperty: "background-color, opacity",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      [REDUCED_MOTION]: "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  hidden: {
    opacity: 0,
  },
  panel: {
    overflow: "hidden",
    height: {
      default: "var(--collapsible-panel-height)",
      ":is([data-starting-style], [data-ending-style])": 0,
    },
    opacity: {
      default: 1,
      ":is([data-starting-style], [data-ending-style])": 0,
    },
    transitionProperty: "height, opacity",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      [REDUCED_MOTION]: "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  content: {
    display: "flex",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-1"],
    alignItems: "flex-start",
  },
});

export interface ChatComposerDrawerProps<M, R = never> {
  /** Its own among its siblings. */
  readonly key: string;
  /** How many items it holds, shown while folded. Without it nothing folds. */
  readonly count?: number | undefined;
  /** What the items are, such as `Attachments`; `Items` by default. */
  readonly label?: string | undefined;
  /** Shown while folded, in place of the count and the label. */
  readonly collapsedSummary?: View.Input<M, R> | undefined;
  /** Whether it is folded. Without it, the drawer holds this itself. */
  readonly isCollapsed?: boolean | undefined;
  /** Whether a drawer without `isCollapsed` starts folded. */
  readonly defaultIsCollapsed?: boolean | undefined;
  /** Returns the message for a press on the bar, or `undefined`. */
  readonly onCollapsedChange?:
    | ((isCollapsed: boolean) => M | undefined)
    | undefined;
  /** StyleX styles merged after the drawer's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatComposerDrawerOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument is what the drawer holds.",
  },
} satisfies OmittedProps;

/** A tray above a composer, for its `drawer`, that holds `children`. */
export const ChatComposerDrawer = <M, R = never>(
  h: Html.H<M>,
  props: ChatComposerDrawerProps<M, R>,
  children: View.Input<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const { count, isCollapsed, label = "Items", onCollapsedChange } = props;
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  return HeldCollapsible(h, {
    key: props.key,
    props: {
      open:
        count === undefined
          ? true
          : isCollapsed === undefined
            ? undefined
            : !isCollapsed,
      defaultOpen: props.defaultIsCollapsed !== true,
    },
    onEmit: { Toggled: ({ open }) => onCollapsedChange?.(!open) },
    view: ({ trigger, panel, open }) =>
      withStyleX(
        withThemeProps(elementOf(h, "div"), "chat-composer-drawer", {
          collapsed: open ? undefined : "collapsed",
        }),
        [styles.root, props.xstyle],
      ).children(
        count !== undefined &&
          trigger(
            withStyleX(elementOf(h, "button"), [
              focusOutlineStyles.focusVisible,
              styles.toggle,
              stylex.defaultMarker(),
            ]),
          )
            .attr("aria-label", `${open ? "Collapse" : "Expand"} ${label}`)
            .children(
              div([styles.toggleContent, open && styles.hidden])
                .attr("aria-hidden", "true")
                .attr("inert", "")
                .children(
                  props.collapsedSummary ?? [
                    Badge(h, { label: count }),
                    withStyleX(elementOf(h, "span"), styles.label).children(
                      label,
                    ),
                  ],
                ),
              div([styles.handle, !open && styles.hidden]),
            ),
        panel(div(styles.panel))?.children(
          div(styles.content).children(children),
        ),
      ),
  });
};
