// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's Carousel on native scrolling. The scroller enters the tab order
 * only when slides overflow. Pass `hasSnap: { pages: "item" }` to flick one slide
 * at a time, or `hasSnap: {}` to flick one view.
 */

import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  radiusVars,
  shadowVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { FOCUS_OWNER, focusOwnerStyles } from "./focusOwner.ts";
import { HStack } from "./HStack.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { ScrollOverflow, TrackScrollOverflow } from "./ScrollOverflow.ts";
import {
  pageByButton,
  Pages,
  type SnapPagingOptions,
  TrackSnapPaging,
} from "./SnapPaging.ts";

const fadeStart = `linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 2px, black ${spacingVars["--spacing-1"]})`;
const fadeEnd = `linear-gradient(to left, transparent 0%, rgba(0,0,0,0.3) 2px, black ${spacingVars["--spacing-1"]})`;
const ring = `calc(${focusVars["--focus-outline-offset"]} + ${focusVars["--focus-outline-width"]})`;
const RTL = ':is([dir="rtl"] *)';

const styles = stylex.create({
  root: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    minWidth: 0,
    maxWidth: "100%",
    overflow: "clip",
    overflowClipMargin: "1px",
  },
  scroller: {
    isolation: "isolate",
    overflowX: "auto",
    overflowY: "hidden",
    paddingBottom: 1,
    marginBottom: -1,
    overscrollBehaviorX: "contain",
    scrollbarWidth: "none",
    outline: "none",
    scrollBehavior: {
      default: "smooth",
      "@media (prefers-reduced-motion: reduce)": "auto",
    },
  },
  snap: { scrollSnapType: "x mandatory" },
  slide: {
    display: "flex",
    flexShrink: 0,
    scrollSnapAlign: "start",
  },
  fadeStart: {
    maskImage: { default: fadeStart, [RTL]: fadeEnd },
  },
  fadeEnd: {
    maskImage: { default: fadeEnd, [RTL]: fadeStart },
  },
  fadeBoth: {
    maskImage: `linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 2px, black ${spacingVars["--spacing-1"]}, black calc(100% - ${spacingVars["--spacing-1"]}), rgba(0,0,0,0.3) calc(100% - 2px), transparent 100%)`,
  },
  navigation: {
    position: "absolute",
    inset: 0,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    pointerEvents: "none",
  },
  pill: {
    "--_button-radius": radiusVars["--radius-full"],
    display: "flex",
    backgroundColor: colorVars["--color-background-popover"],
    borderRadius: radiusVars["--radius-full"],
    boxShadow: shadowVars["--shadow-med"],
    pointerEvents: "auto",
    transitionProperty: "opacity",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  unavailable: {
    visibility: { default: "hidden", ":focus-within": "visible" },
    pointerEvents: "none",
    opacity: { default: 0, ":focus-within": 1 },
  },
  start: { marginInlineStart: ring },
  end: { marginInlineEnd: ring },
  mirror: { transform: { default: null, [RTL]: "scaleX(-1)" } },
});

const scrollPaddingStyles = stylex.create({
  0: { scrollPaddingInline: spacingVars["--spacing-0"] },
  0.5: { scrollPaddingInline: spacingVars["--spacing-0-5"] },
  1: { scrollPaddingInline: spacingVars["--spacing-1"] },
  1.5: { scrollPaddingInline: spacingVars["--spacing-1-5"] },
  2: { scrollPaddingInline: spacingVars["--spacing-2"] },
  3: { scrollPaddingInline: spacingVars["--spacing-3"] },
  4: { scrollPaddingInline: spacingVars["--spacing-4"] },
  5: { scrollPaddingInline: spacingVars["--spacing-5"] },
  6: { scrollPaddingInline: spacingVars["--spacing-6"] },
  8: { scrollPaddingInline: spacingVars["--spacing-8"] },
  10: { scrollPaddingInline: spacingVars["--spacing-10"] },
});

const Edge = Schema.Literals(["start", "end"]);
type Edge = typeof Edge.Type;

const Scroller = Html.ref("AstryxCarousel.scroller", "div");
const Page = Command.make(
  "AstryxCarousel.Page",
  {
    args: {
      key: Schema.String,
      edge: Edge,
      paging: Schema.Boolean,
      loop: Schema.Boolean,
    },
  },
  ({ key, edge, loop, paging }) =>
    Effect.gen(function* () {
      const refs = yield* Renderer.Refs;
      const found = yield* refs.lookup(Scroller.at(key));
      if (Option.isNone(found)) return;
      const scroller = found.value;
      const sign = getComputedStyle(scroller).direction === "rtl" ? -1 : 1;
      const travel = scroller.scrollWidth - scroller.clientWidth;
      const offset = scroller.scrollLeft * sign;
      if (loop && edge === "end" && offset >= travel - 1) {
        scroller.scrollTo({ left: 0 });
        return;
      }
      if (loop && edge === "start" && offset <= 1) {
        scroller.scrollTo({ left: travel * sign });
        return;
      }
      const width =
        scroller.firstElementChild?.getBoundingClientRect().width ?? 0;
      const page = Math.max(width, scroller.clientWidth - width * 0.5);
      if (paging) {
        pageByButton(scroller, edge === "end" ? page : -page);
        return;
      }
      scroller.scrollBy({ left: (edge === "end" ? 1 : -1) * sign * page });
    }),
);

const CarouselMessage = UiSchema.TaggedEnum({
  Measured: ScrollOverflow.fields,
  Paged: { edge: Edge },
});

const TrackCarousel = Html.component({
  name: "AstryxCarousel",
  props: Schema.Struct({
    id: Schema.String,
    pages: Schema.NullOr(Pages),
    loop: Schema.Boolean,
  }),
  model: ScrollOverflow,
  message: CarouselMessage,
  restore: false,
}).make({
  init: () => ({
    overflowStart: false,
    overflowEnd: false,
    hasOverflow: false,
  }),
  update: {
    Measured: ($, { overflowStart, overflowEnd, hasOverflow }) =>
      $.set({ overflowStart, overflowEnd, hasOverflow }),
    Paged: ($, { edge }) =>
      $.run(
        Page.make({
          key: $.props.id,
          edge,
          paging: $.props.pages !== null,
          loop: $.props.loop,
        }).pipe(Command.asNoop),
      ),
  },
  parts: (p, model) => ({
    ...model,
    scroller: p.part("div", (node) =>
      node
        .ref(Scroller.at(p.props.id))
        .onMount(
          (p.props.pages === null
            ? TrackScrollOverflow()
            : TrackSnapPaging({ pages: p.props.pages })
          ).pipe(Mount.map(CarouselMessage.Measured)),
        ),
    ),
    button: p.part("button", (node, edge: Edge) =>
      node.on("click", CarouselMessage.Paged({ edge })),
    ),
  }),
});

export interface CarouselLookProps<M, R = never> {
  readonly key?: string | undefined;
  readonly children: readonly {
    readonly key: string;
    readonly content: View.Input<M, R>;
  }[];
  readonly gap?: 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | undefined;
  readonly hasButtons?: boolean | undefined;
  readonly hasEdgeFade?: boolean | undefined;
  readonly hasLoop?: boolean | undefined;
  readonly hasSnap?: boolean | SnapPagingOptions | undefined;
  readonly padding?: SpacingStep | undefined;
  readonly label?: string | undefined;
  readonly "data-testid"?: string | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const CarouselOmittedProps = {
  ref: sharedOmissions.ref,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  handleRef: {
    rule: "react-runtime",
    reason:
      "A React imperative ref. Carousel's own controls issue Effect commands.",
  },
} satisfies OmittedProps;

export const Carousel = <M, R = never>(
  h: Html.H<M>,
  props: CarouselLookProps<M, R>,
) => {
  const gap = props.gap ?? 1;
  const label = props.label ?? "Carousel";
  const loop = props.hasLoop === true;
  const fade = props.hasEdgeFade !== false;
  return TrackCarousel(h, {
    key: props.key,
    props: {
      id: h.id("carousel", props.key),
      pages:
        typeof props.hasSnap === "object"
          ? (props.hasSnap.pages ?? "view")
          : null,
      loop,
    },
    view: (track) => {
      const control = (edge: Edge) => {
        const atStart = edge === "start";
        const enabled = loop
          ? track.hasOverflow
          : atStart
            ? track.overflowStart
            : track.overflowEnd;
        const base = elementOf(h, "button").attr("type", "button");
        return withStyleX(elementOf(h, "div"), [
          styles.pill,
          styles[edge],
          !enabled && styles.unavailable,
        ]).children(
          IconButton(h, {
            label: atStart ? "Previous slides" : "Next slides",
            variant: "ghost",
            size: "sm",
            icon: Icon(h, {
              icon: atStart ? "chevronLeft" : "chevronRight",
              size: "xsm",
              xstyle: styles.mirror,
            }),
            element: enabled ? track.button(base, edge) : base,
          })
            .attr("aria-disabled", enabled ? undefined : "true")
            .attr("tabindex", enabled ? undefined : "-1"),
        );
      };
      return withStyleX(withThemeProps(elementOf(h, "div"), "carousel", {}), [
        styles.root,
        focusOwnerStyles.focusWithinOwner,
        props.xstyle,
      ])
        .attr("role", "region")
        .attr("aria-label", label)
        .attr("aria-roledescription", "carousel")
        .attr("data-testid", props["data-testid"])
        .children(
          track
            .scroller(
              withStyleX(
                withThemeProps(
                  HStack(h, {
                    gap,
                    vAlign: "center",
                    paddingInline: props.padding,
                  }),
                  "carousel-scroller",
                  {
                    gap,
                    padding: props.padding,
                    snap: props.hasSnap ? "snap" : undefined,
                    edgeFade: fade ? "edge-fade" : undefined,
                  },
                ),
                [
                  styles.scroller,
                  !!props.hasSnap && styles.snap,
                  props.padding !== undefined &&
                    scrollPaddingStyles[props.padding],
                  fade &&
                    track.overflowStart &&
                    (track.overflowEnd ? styles.fadeBoth : styles.fadeStart),
                  fade &&
                    !track.overflowStart &&
                    track.overflowEnd &&
                    styles.fadeEnd,
                ],
              ),
            )
            .attr("role", "group")
            .attr("aria-label", label)
            .attr("tabindex", track.hasOverflow ? "0" : "-1")
            .attr(FOCUS_OWNER, "")
            .children(
              props.children.map(({ key, content }, index) =>
                withStyleX(elementOf(h, "div"), styles.slide)
                  .key(key)
                  .attr("role", "group")
                  .attr("aria-roledescription", "slide")
                  .attr(
                    "aria-label",
                    `Slide ${String(index + 1)} of ${String(props.children.length)}`,
                  )
                  .children(content),
              ),
            ),
          props.hasButtons === false
            ? null
            : withStyleX(elementOf(h, "div"), styles.navigation).children(
                control("start"),
                control("end"),
              ),
        );
    },
  });
};
