// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Outline`, a page's table of contents: the look of Astryx 0.7.35
 * `Outline/Outline.tsx` on the kit's `NavigationLinks`, whose landmark, list,
 * links and arrow keys are the kit's. The styles are copied, since Astryx keeps
 * them private.
 *
 * The scroll spy marks the last heading that reached the top of whatever
 * scrolls the headings, the page or a container. The headings are found by id,
 * so the outline may sit outside that container. At the end of the scroll it
 * marks the last heading, or the one whose link was pressed.
 *
 * A pressed link is a plain `#id` link, so the browser or the app's router
 * scrolls and writes the hash. Effect's router leaves focus on the link, where
 * Astryx moves it to the heading. A `scroll-margin-top` on the headings keeps
 * them clear of a fixed header, and the spy reads it too.
 *
 * The caller can derive its items with `parseOutlineFromMarkdown` or apply
 * `ObserveOutline` to a DOM container and hold the emitted items in its Model.
 * CSS `scroll-behavior` controls smooth scrolling. Space remains a browser
 * scroll key on links.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import type * as Markdown from "effect/ui/html/Markdown";
import * as MarkdownParser from "effect/ui/html/MarkdownParser";
import * as KitNavigationLinks from "effect/ui/kit/NavigationLinks";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { inlineText, markdownPlaces } from "./markdownPlaces.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";

// Copied from Astryx 0.7.35 `Outline/Outline.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "row",
    position: "relative",
    gap: spacingVars["--spacing-0-5"],
    width: "100%",
  },
  track: {
    position: "relative",
    width: "2px",
    flexShrink: 0,
    order: -1,
  },
  dividerLine: {
    position: "absolute",
    insetBlockStart: 0,
    insetBlockEnd: 0,
    insetInlineStart: 0,
    width: "2px",
    backgroundColor: colorVars["--color-border"],
    borderRadius: radiusVars["--radius-full"],
    pointerEvents: "none",
  },
  indicator: {
    position: "absolute",
    insetInlineStart: 0,
    width: "2px",
    backgroundColor: colorVars["--color-icon-primary"],
    borderRadius: radiusVars["--radius-full"],
    pointerEvents: "none",
    zIndex: 1,
    positionAnchor: "--outline-active",
    top: "anchor(--outline-active top, 0px)",
    height: "anchor-size(--outline-active height, 0px)",
    transitionProperty: "top, height",
    transitionDuration: {
      default: durationVars["--duration-fast-min"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  activeAnchor: {
    anchorName: "--outline-active",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    margin: 0,
    padding: 0,
    listStyle: "none",
    flex: 1,
    minWidth: 0,
  },
  item: {
    listStyleType: "none",
    margin: 0,
    padding: 0,
  },
  link: {
    alignItems: "center",
    borderRadius: radiusVars["--radius-element"],
    boxSizing: "border-box",
    color: colorVars["--color-text-secondary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    display: "flex",
    fontWeight: fontWeightVars["--font-weight-normal"],
    position: "relative",
    textAlign: "start",
    textDecoration: "none",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionProperty: "background-color, color",
    transitionTimingFunction: easeVars["--ease-standard"],
    width: "100%",
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
      "@media (hover: hover)": {
        color: colorVars["--color-text-primary"],
      },
    },
  },
  activeLink: {
    color: colorVars["--color-text-primary"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

const densityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInlineEnd: spacingVars["--spacing-2"],
  },
  default: {
    paddingBlock: spacingVars["--spacing-2"],
    paddingInlineEnd: spacingVars["--spacing-2"],
  },
});

const indentStyles = stylex.create({
  level1: { paddingInlineStart: spacingVars["--spacing-3"] },
  level2: { paddingInlineStart: spacingVars["--spacing-7"] },
  level3: { paddingInlineStart: spacingVars["--spacing-11"] },
  level4: { paddingInlineStart: spacingVars["--spacing-12"] },
});

const indentOf = (level: number) => {
  if (level <= 2) return indentStyles.level1;
  if (level === 3) return indentStyles.level2;
  return level === 4 ? indentStyles.level3 : indentStyles.level4;
};

const pxOrZero = (value: string) => Number(value.replace("px", "")) || 0;

const scrollerOf = (heading: HTMLElement): Element => {
  const { body, documentElement } = document;
  let node = heading.parentElement;
  while (node !== null && node !== body && node !== documentElement) {
    if (
      node.scrollHeight > node.clientHeight &&
      /auto|scroll/u.test(getComputedStyle(node).overflowY)
    )
      return node;
    node = node.parentElement;
  }
  return documentElement;
};

const makeActiveReader = (nav: HTMLElement, ids: readonly string[]) => {
  let pressed: string | undefined;
  return (event: Event | null): string | undefined => {
    if (event?.type === "click") {
      const link = [...nav.querySelectorAll("a")].findIndex((a) =>
        a.contains(event.target as Node),
      );
      pressed = ids[link];
    }
    const headings = ids.flatMap(
      (id) =>
        document.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`) ?? [],
    );
    const [first] = headings;
    if (first === undefined) return undefined;
    const scroller = scrollerOf(first);
    const top =
      (scroller === document.documentElement
        ? 0
        : scroller.getBoundingClientRect().top) +
      pxOrZero(getComputedStyle(scroller).scrollPaddingTop);
    const distanceBelow = (heading: HTMLElement) =>
      heading.getBoundingClientRect().top -
      top -
      pxOrZero(getComputedStyle(heading).scrollMarginTop);
    if (
      scroller.scrollTop + scroller.clientHeight >=
      scroller.scrollHeight - 2
    ) {
      const target = headings.find(({ id }) => id === pressed);
      if (target !== undefined && distanceBelow(target) >= -1) return target.id;
      if (scroller.scrollTop > 0) return headings.at(-1)?.id;
    } else if (event?.type === "scrollend") pressed = undefined;
    return (
      headings.findLast((heading) => distanceBelow(heading) <= 1) ?? first
    ).id;
  };
};

const TrackActive = Mount.makeStream(
  "Outline.TrackActive",
  { args: { ids: Schema.Array(Schema.String) } },
  (nav: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.switchMap(({ ids }) =>
        Stream.mergeAll(
          [
            Stream.succeed(null),
            Stream.fromEventListener<Event>(window, "resize"),
            Stream.fromEventListener<Event>(document, "scroll", {
              capture: true,
            }),
            Stream.fromEventListener<Event>(document, "scrollend", {
              capture: true,
            }),
            Stream.fromEventListener<Event>(nav, "click"),
          ],
          { concurrency: "unbounded" },
        ).pipe(
          Stream.map(makeActiveReader(nav, ids)),
          Stream.filter((id) => id !== undefined),
          Stream.changes,
        ),
      ),
    ),
);

const OutlineMessage = UiSchema.TaggedEnum({
  ReadOutline: { id: Schema.String },
});

const OutlineEvents = UiSchema.TaggedEnum({
  /** Another heading is being read, after a scroll or a pressed link. */
  ChangedActive: { id: Schema.String },
});

const SpiedLinks = Html.component({
  name: "AstryxOutline",
  props: Schema.Struct({ ids: Schema.Array(Schema.String) }),
  model: Schema.Struct({ activeId: Schema.UndefinedOr(Schema.String) }),
  message: OutlineMessage,
  events: OutlineEvents,
  restore: false,
}).make({
  init: ($) => ({ activeId: $.props.ids[0] }),
  update: ($, { id }) =>
    id === $.model.activeId
      ? $.model
      : $.set({ activeId: id }).emit(OutlineEvents.ChangedActive({ id })),
  parts: (p, model) =>
    p.child(KitNavigationLinks.NavigationLinks, {
      props: { orientation: "vertical" },
      parts: (links) => ({
        ...links,
        activeId: model.activeId,
        root: p.part(links.root, (b) =>
          b.onMount(
            TrackActive({ ids: p.props.ids }).pipe(
              Mount.map((id) => OutlineMessage.ReadOutline({ id })),
            ),
          ),
        ),
      }),
    }),
});

export const OutlineItem = Schema.Struct({
  /** The id of the heading the link goes to. */
  id: Schema.String,
  label: Schema.String,
  /** The heading's level, from 1 to 6. */
  level: Schema.Number,
});
export type OutlineItem = typeof OutlineItem.Type;

/** Uses the same heading IDs and inline text as Markdown. Pass the rendered document when it was parsed with custom options. */
export const parseOutlineFromMarkdown = (
  source: string | Markdown.Document,
): readonly OutlineItem[] => {
  const document =
    typeof source === "string"
      ? MarkdownParser.parseMarkdownLenient(source).document
      : source;
  return Array.from(markdownPlaces(document).headingIds, ([heading, id]) => ({
    id,
    label: inlineText(heading.content),
    level: heading.level,
  }));
};

const readHeadings = (root: HTMLElement): readonly OutlineItem[] =>
  Array.from(
    root.querySelectorAll("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]"),
    (heading) => ({
      id: heading.id,
      label: (heading.textContent ?? "").trim(),
      level: Number(heading.tagName.slice(1)),
    }),
  ).filter(({ id, label }) => id !== "" && label !== "");

const sameHeadings = (
  left: readonly OutlineItem[],
  right: readonly OutlineItem[],
) =>
  left.length === right.length &&
  left.every(({ id, label, level }, index) => {
    const other = right[index];
    return other?.id === id && other.label === label && other.level === level;
  });

/** Emits headings with nonempty IDs and text on mount and when the heading list changes. */
export const ObserveOutline = Mount.makeStream(
  "Outline.ObserveOutline",
  {},
  (root: HTMLElement) =>
    Stream.callback<readonly OutlineItem[]>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const report = () => {
            Queue.offerUnsafe(queue, readHeadings(root));
          };
          const observer = new MutationObserver(report);
          observer.observe(root, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["id"],
          });
          report();
          return observer;
        }),
        (observer) =>
          Effect.sync(() => {
            observer.disconnect();
          }),
      ),
    ).pipe(Stream.changesWith(sameHeadings)),
);

/** The props that draw the outline, with Astryx's names and values. */
export interface OutlineLookProps<M = never> {
  /** The headings, in the order they are on the page. */
  readonly items: readonly OutlineItem[];
  /**
   * Marks this item instead of the one the scroll spy reads. The spy still
   * emits `ChangedActive`.
   */
  readonly activeId?: string | undefined;
  /** Called on unmodified link activation without preventing navigation. */
  readonly onNavigateStart?: ((id: string) => M | undefined) | undefined;
  /** Names the landmark, `Table of contents` by default. */
  readonly label?: string | undefined;
  readonly density?: "default" | "compact" | undefined;
  /** StyleX styles merged after the nav's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export type OutlineProps<M> = OutlineLookProps<M> &
  Pick<
    View.Child.Options<never, typeof OutlineEvents.Type, M>,
    "key" | "onEmit"
  >;

export const OutlineOmittedProps = {
  onActiveIdChange: {
    rule: "kit-owns-it",
    reason: "The `ChangedActive` event.",
  },
  onNavigateEnd: {
    rule: "out-of-scope",
    reason:
      "Native fragment navigation and the router own scrolling, so Outline cannot pair a completion with each activation.",
  },
  hasScrollOnClick: {
    rule: "out-of-scope",
    reason:
      "Keeping the fragment updated while suppressing its scroll needs a router policy.",
  },
  offset: {
    rule: "out-of-scope",
    reason:
      "Set scroll-padding-top on the scroll container for fixed header clearance. The browser and the spy also read each heading's scroll-margin-top.",
  },
  scrollContainerRef: {
    rule: "react-runtime",
    reason: "A React ref; the spy finds what scrolls the headings.",
  },
} satisfies OmittedProps;

/** Links to a page's headings that mark the one being read. */
export const Outline = <M>(
  h: Html.H<M>,
  props: OutlineProps<M>,
): View.Child<M> => {
  const { items, density = "default", onNavigateStart } = props;
  return SpiedLinks(h, {
    key: props.key,
    props: { ids: items.map(({ id }) => id) },
    onEmit: props.onEmit,
    view: ({ root, list, item, link, activeId: spiedId }) => {
      const activeId = props.activeId ?? spiedId;
      return withStyleX(
        withThemeProps(root(elementOf(h, "nav")), "outline", { density }),
        [styles.root, props.xstyle],
      )
        .attr("aria-label", props.label ?? "Table of contents")
        .children(
          withStyleX(list(elementOf(h, "ul")), [styles.list])
            .attr("role", "list")
            .children(
              items.map(({ id, label, level }) => {
                const isActive = id === activeId;
                const dir = cutTextDirection(label);
                const anchor = elementOf(h, "a");
                const element =
                  onNavigateStart === undefined
                    ? anchor
                    : anchor.on(
                        "click",
                        ({ button, alt, ctrl, meta, shift }) =>
                          button === 0 && !alt && !ctrl && !meta && !shift
                            ? onNavigateStart(id)
                            : undefined,
                        { preventDefault: false },
                      );
                return withStyleX(item(elementOf(h, "li")), [styles.item])
                  .key(id)
                  .children(
                    withStyleX(
                      withThemeProps(
                        link({ element, active: isActive }),
                        "outline-item",
                        { active: isActive ? "active" : undefined, level },
                      ),
                      [
                        styles.link,
                        interactionOverlayStyles.backgroundColor,
                        densityStyles[density],
                        indentOf(level),
                        isActive && [styles.activeLink, styles.activeAnchor],
                        focusOutlineStyles.focusVisible,
                      ],
                    )
                      .attr("href", `#${encodeURIComponent(id)}`)
                      .attr("aria-current", isActive ? "location" : undefined)
                      .onMount(PressFeedback())
                      .children(
                        withStyleX(elementOf(h, "span"), [
                          styles.label,
                          dir !== undefined && truncatedTextStyles.pageAlign,
                        ])
                          .attr("dir", dir)
                          .children(label),
                      ),
                  );
              }),
            ),
          withStyleX(elementOf(h, "div"), [styles.track])
            .attr("aria-hidden", "true")
            .children(withStyleX(elementOf(h, "span"), [styles.dividerLine])),
          withStyleX(
            withThemeProps(elementOf(h, "span"), "outline-indicator", {}),
            [styles.indicator],
          ).attr("aria-hidden", "true"),
        );
    },
  });
};
