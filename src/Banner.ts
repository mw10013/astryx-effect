// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Banner`, ported from Astryx 0.7.35 `Banner/Banner.tsx` to an
 * Effect UI view function: a header filled in the status color, holding the
 * status icon, the title and description, and any end content, over an
 * optional card-background area for `children`. The styles are copied, since
 * Astryx keeps them private; the end area's edge compensation is
 * `Layout/edgeCompensation.stylex.ts`'s `edgeCompSlot` at `--spacing-2`,
 * copied as a static style.
 *
 * `role: "alert"` lands on the title and description, with `aria-label`, so
 * the controls in the end area are not read as part of the alert; any other
 * role lands on the frame. The caller owns focus after dismissal. The
 * kit has no focus history for an inline notice.
 */

import type { BannerContainer, BannerStatus } from "@astryxdesign/core/Banner";
import { stableClassName } from "@astryxdesign/core/naming";
import {
  borderVars,
  colorVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  classOf,
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Tooltip } from "./Tooltip.ts";

export type { BannerContainer, BannerStatus } from "@astryxdesign/core/Banner";

// Copied from Astryx 0.7.35 `Banner/Banner.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    fontFamily: "inherit",
  },
  rootElevatedCard: {
    borderRadius: `var(--_banner-radius, ${radiusVars["--radius-container"]})`,
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    flexWrap: "wrap",
    columnGap: spacingVars["--spacing-2"],
    rowGap: spacingVars["--spacing-3"],
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
  },
  headerCardStandalone: {
    borderRadius: `var(--_banner-radius, ${radiusVars["--radius-container"]})`,
  },
  headerCardWithContent: {
    borderStartStartRadius: `var(--_banner-radius, ${radiusVars["--radius-container"]})`,
    borderStartEndRadius: `var(--_banner-radius, ${radiusVars["--radius-container"]})`,
    borderEndStartRadius: 0,
    borderEndEndRadius: 0,
  },
  headerCentered: {
    alignItems: "center",
  },
  headerContent: {
    display: "flex",
    flexDirection: "column",
    gap: 0,
    flex: 1,
    minWidth: 0,
  },
  headerContentWithEndContent: {
    flexBasis: "8rem",
  },
  title: {
    margin: 0,
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
  description: {
    margin: 0,
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
  statusForeground: {
    color: "inherit",
  },
  iconWrapper: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
  },
  endArea: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: spacingVars["--spacing-2"],
    flexShrink: 0,
    color: colorVars["--color-text-primary"],
    maxWidth: "100%",
    marginInlineStart: "auto",
    marginBlock: `calc(-1 * (${spacingVars["--spacing-3"]} - ${spacingVars["--spacing-2"]}))`,
  },
  // `edgeCompSlot.inset(spacingVars['--spacing-2'])`.
  endAreaInset: {
    marginInlineStart: {
      default: null,
      ":has(> [data-astryx-edge-comp]:first-child)": `calc(-1 * ${spacingVars["--spacing-2"]})`,
    },
    marginInlineEnd: {
      default: null,
      ":has(> [data-astryx-edge-comp]:last-child)": `calc(-1 * ${spacingVars["--spacing-2"]})`,
    },
  },
  contentArea: {
    backgroundColor: colorVars["--color-background-card"],
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineEndWidth: borderVars["--border-width"],
    borderBlockEndWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineEndStyle: "solid",
    borderBlockEndStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
    borderInlineEndColor: colorVars["--color-border"],
    borderBlockEndColor: colorVars["--color-border"],
  },
  contentAreaCard: {
    borderEndStartRadius: `var(--_banner-radius, ${radiusVars["--radius-container"]})`,
    borderEndEndRadius: `var(--_banner-radius, ${radiusVars["--radius-container"]})`,
  },
});

const FORCED_OUTLINE = {
  outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
  outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
  outlineColor: {
    default: null,
    "@media (forced-colors: active)": "CanvasText",
  },
  outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
} as const;

// Copied from Astryx 0.7.35 `Banner/Banner.tsx`.
const statusStyles = stylex.create({
  info: {
    backgroundColor: colorVars["--color-info-muted"],
    color: colorVars["--color-on-info-muted"],
    ...FORCED_OUTLINE,
  },
  warning: {
    backgroundColor: colorVars["--color-warning-muted"],
    color: colorVars["--color-on-warning-muted"],
    ...FORCED_OUTLINE,
  },
  error: {
    backgroundColor: colorVars["--color-error-muted"],
    color: colorVars["--color-on-error-muted"],
    ...FORCED_OUTLINE,
  },
  success: {
    backgroundColor: colorVars["--color-success-muted"],
    color: colorVars["--color-on-success-muted"],
    ...FORCED_OUTLINE,
  },
});

// Copied from Astryx 0.7.35 `Banner/Banner.tsx`.
const elevationStyles = stylex.create({
  none: { boxShadow: "none" },
  low: { boxShadow: shadowVars["--shadow-low"] },
  med: { boxShadow: shadowVars["--shadow-med"] },
  high: { boxShadow: shadowVars["--shadow-high"] },
});

const statusControlStyles = stylex.create({
  info: {
    "--color-text-primary": colorVars["--color-on-info-muted"],
  },
  warning: {
    "--color-text-primary": colorVars["--color-on-warning-muted"],
  },
  error: {
    "--color-text-primary": colorVars["--color-on-error-muted"],
  },
  success: {
    "--color-text-primary": colorVars["--color-on-success-muted"],
  },
});
const controlStyles = stylex.create({
  expanded: { transform: "rotate(180deg)" },
});
export type BannerElevation = keyof typeof elevationStyles;

export interface BannerProps<M, R = never> {
  readonly key?: string | undefined;
  readonly isDismissable?: boolean | undefined;
  readonly dismissLabel?: string | undefined;
  readonly onDismiss?: M | undefined;
  readonly collapsible?:
    | boolean
    | { readonly defaultIsOpen?: boolean | undefined }
    | undefined;
  /** The icon and the header's colors. */
  readonly status: BannerStatus;
  readonly title: View.Content<M, R> | string;
  /** A supporting line below the title. */
  readonly description?: View.Content<M, R> | string | undefined;
  /** Drawn in place of the status icon. */
  readonly icon?: View.Content<M, R> | undefined;
  /** Actions at the header's end, such as a `Button` or several. */
  readonly endContent?: View.Input<M, R>;
  /** Drawn below the header, in a card-background area. */
  readonly children?: View.Input<M, R>;
  /** `card` by default, with rounded corners; `section` is square. */
  readonly container?: BannerContainer | undefined;
  /** The resting shadow, `none` by default. */
  readonly elevation?: BannerElevation | undefined;
  /** `alert` marks an urgent message, on the title and description. */
  readonly role?: Html.AriaRole | undefined;
  /** The name of the alert, or of the frame without one. */
  readonly "aria-label"?: string | undefined;
  /** StyleX styles merged after the frame's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const BannerOmittedProps = {} satisfies OmittedProps;

const BannerMessage = UiSchema.TaggedEnum({
  Dismissed: {},
  Toggled: { open: Schema.Boolean },
});
const BannerEvent = UiSchema.TaggedEnum({ Dismissed: {} });
const HeldBanner = Html.component({
  name: "AstryxBanner",
  props: Schema.Struct({ defaultIsOpen: Schema.Boolean }),
  model: Schema.Struct({ open: Schema.Boolean, dismissed: Schema.Boolean }),
  message: BannerMessage,
  events: BannerEvent,
}).make({
  init: ({ props }) => ({ open: props.defaultIsOpen, dismissed: false }),
  update: {
    Dismissed: ($) =>
      $.evolve({ dismissed: true }).emit(BannerEvent.Dismissed()),
    Toggled: ($, { open }) => $.evolve({ open }),
  },
  parts: (p, model) =>
    p.child(KitCollapsible.Collapsible, {
      props: { open: model.open },
      onEmit: {
        Toggled: ({ open }) => BannerMessage.Toggled({ open }),
        Settled: () => undefined,
      },
      parts: ({ trigger, panel }) => ({
        ...model,
        trigger,
        panel,
        dismiss: p.part("button", (b) =>
          b.attr("type", "button").on("click", BannerMessage.Dismissed()),
        ),
      }),
    }),
});

type BannerParts = Parameters<
  NonNullable<Parameters<typeof HeldBanner>[1]["view"]>
>[0];

export function Banner<M, R = never>(
  h: Html.H<M>,
  props: BannerProps<M, R> & {
    isDismissable?: false | undefined;
    collapsible?: false | undefined;
  },
): ElementOf<M, "div", R>;
export function Banner<M, R = never>(
  h: Html.H<M>,
  props: BannerProps<M, R>,
): View.Content<M, R>;
export function Banner<M, R = never>(h: Html.H<M>, props: BannerProps<M, R>) {
  if (
    !props.isDismissable &&
    !(props.collapsible && isRenderable(props.children))
  )
    return drawBanner(h, props);
  return HeldBanner(h, {
    key: props.key,
    props: {
      defaultIsOpen:
        typeof props.collapsible === "object" &&
        props.collapsible.defaultIsOpen === true,
    },
    onEmit: () => props.onDismiss,
    view: (parts) =>
      parts.dismissed ? h.div.attr("hidden", "") : drawBanner(h, props, parts),
  });
}

const drawBanner = <M, R = never>(
  h: Html.H<M>,
  props: BannerProps<M, R>,
  parts?: BannerParts,
): ElementOf<M, "div", R> => {
  const { status } = props;
  const container = props.container ?? "card";
  const elevation = props.elevation ?? "none";
  const isCard = container === "card";
  const isAlert = props.role === "alert";
  const hasDescription = props.description !== undefined;
  const hasEnd = isRenderable(props.endContent);
  const hasToggle = !!props.collapsible && isRenderable(props.children);
  const hasContent =
    isRenderable(props.children) && (!hasToggle || parts?.open === true);
  const toggleLabel = parts?.open ? "Collapse" : "Expand";
  const dismissLabel =
    props.dismissLabel ??
    (typeof props.title === "string" ? `Dismiss ${props.title}` : "Dismiss");
  const controls = classOf(statusControlStyles[status]);

  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  const panel = () =>
    withThemeProps(
      div([styles.contentArea, isCard && styles.contentAreaCard]),
      "banner-content",
      { container, status },
    );
  const content =
    hasToggle && parts
      ? parts.panel(panel())?.children(props.children)
      : hasContent && panel().children(props.children);
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "banner-frame", {
      container,
      elevation,
    }),
    [
      styles.root,
      elevationStyles[elevation],
      isCard && elevation !== "none" && styles.rootElevatedCard,
      props.xstyle,
    ],
  )
    .attr("role", isAlert ? undefined : props.role)
    .attr("aria-label", isAlert ? undefined : props["aria-label"])
    .children(
      withThemeProps(
        div([
          styles.header,
          !hasDescription &&
            (hasEnd || props.isDismissable === true) &&
            styles.headerCentered,
          statusStyles[status],
          isCard &&
            (hasContent
              ? styles.headerCardWithContent
              : styles.headerCardStandalone),
        ]),
        "banner",
        { container, status },
      ).children(
        props.icon === undefined
          ? Icon(h, { icon: status, size: "md" })
              .class(stableClassName("banner-icon"))
              .attr("data-status", status)
          : withThemeProps(div(styles.iconWrapper), "banner-icon", { status })
              .attr("aria-hidden", "true")
              .children(props.icon),
        withThemeProps(
          div([
            styles.headerContent,
            hasEnd && styles.headerContentWithEndContent,
          ]),
          "banner-message",
          {},
        )
          .attr("role", isAlert ? "alert" : undefined)
          .attr("aria-label", isAlert ? props["aria-label"] : undefined)
          .children(
            withThemeProps(
              div([styles.title, styles.statusForeground]),
              "banner-title",
              {},
            ).children(props.title),
            hasDescription && " ",
            hasDescription &&
              withThemeProps(
                div([styles.description, styles.statusForeground]),
                "banner-description",
                {},
              ).children(props.description),
          ),
        (hasEnd || hasToggle || props.isDismissable === true) &&
          div([styles.endArea, styles.endAreaInset]).children(
            props.endContent,
            hasToggle &&
              parts &&
              Tooltip(h, {
                key: "toggle",
                content: toggleLabel,
                view: ({ trigger }) =>
                  IconButton(h, {
                    element: parts.trigger(h.button),
                    tooltip: trigger,
                    label: toggleLabel,
                    variant: "ghost",
                    size: "sm",
                    icon: Icon(h, {
                      icon: "chevronDown",
                      size: "sm",
                      color: "inherit",
                      xstyle: parts.open && controlStyles.expanded,
                    }),
                  }).class(controls),
              }),
            props.isDismissable &&
              parts &&
              Tooltip(h, {
                key: "dismiss",
                content: props.dismissLabel ?? "Dismiss",
                view: ({ trigger }) =>
                  IconButton(h, {
                    element: parts.dismiss(h.button),
                    tooltip: trigger,
                    label: dismissLabel,
                    variant: "ghost",
                    size: "sm",
                    icon: Icon(h, {
                      icon: "close",
                      size: "sm",
                      color: "inherit",
                    }),
                  }).class(stableClassName("banner-close"), controls),
              }),
          ),
      ),
      content,
    );
};
