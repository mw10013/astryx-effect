// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNavMegaMenu`: a nav item that opens a wide panel of links, on
 * the kit's `NavigationMenu`, with the look of Astryx 0.7.35
 * `TopNav/TopNavMegaMenu.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/NavigationMenu` documents it:
 * the trigger is a disclosure button that keeps focus as its panel opens, and
 * Tab goes on into the panel. Each mega menu is a kit menu of one item that
 * holds its own open state, and closes when another opens.
 *
 * `items` and `featured` are functions of the panel, which Astryx hands its
 * items through React context. Pass it to each `TopNavMegaMenuItem` and
 * `TopNavMegaMenuFeaturedCard`: it says how to draw them, and their links
 * close the panel with it. In an `AppShell`'s phone drawer, with
 * `renderMode: "drawer-content"`, the menu is a row that opens its items
 * inline, on the kit's `Collapsible`.
 *
 * Astryx places the panel against the `TopNav` around it. Here `anchor` is the
 * `id` of that `TopNav`, and `align` the slot the menu is in; without `anchor`
 * the panel opens from the trigger.
 *
 * Link picks follow the link without moving focus back to the trigger.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { navItemStyles } from "@astryxdesign/core/NavItem/navItemStyles.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Types from "effect/Types";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as KitNavigationMenu from "effect/ui/kit/NavigationMenu";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Grid } from "./Grid.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  isRenderable,
  layerGutter,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { popoverPositionerStyles } from "./Popover.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { scopeOf } from "./scope.ts";
import type { TopNavRenderMode } from "./TopNav.ts";

const TRANSITIONING = ":is([data-starting-style],[data-ending-style])";

// Copied from Astryx 0.7.35 `TopNav/TopNavMegaMenu.tsx`. The kit's starting and
// ending styles stand in for `:popover-open`, its `--available-height` for the
// layer's `stretch`, and its panel height for the drawer's `0fr` row.
const styles = stylex.create({
  trigger: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1-5"],
    paddingInline: spacingVars["--spacing-3"],
    borderRadius: radiusVars["--radius-element"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
    textDecoration: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color, color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
    backgroundColor: {
      default: "transparent",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    borderWidth: 0,
    borderStyle: "none",
    fontFamily: "inherit",
  },
  triggerOpen: {
    color: colorVars["--color-text-primary"],
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    width: "1em",
    height: "1em",
    fontSize: "inherit",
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
  panel: {
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    width: "max-content",
    maxInlineSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxInlineSize})`,
      `calc(${layerViewportInset.maxInlineSizeFallback})`,
    ),
    maxHeight: "var(--available-height)",
    opacity: { default: 1, [TRANSITIONING]: 0 },
    transform: {
      default: "translateY(0)",
      [TRANSITIONING]: `translateY(calc(-4px * ${reducedMotionTransform.factor}))`,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionProperty: {
      default: "opacity, transform",
      "@media (prefers-reduced-motion: reduce)": "opacity",
    },
    transitionDuration: {
      default: durationVars["--duration-medium-min"],
      "@media (prefers-reduced-motion: reduce)": "200ms",
    },
    transitionTimingFunction: {
      default: easeVars["--ease-standard"],
      "@media (prefers-reduced-motion: reduce)":
        "cubic-bezier(0.42, 0, 0.58, 1)",
    },
  },
  panelContainer: {
    backgroundColor: colorVars["--color-background-popover"],
    borderTopWidth: borderVars["--border-width"],
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
    borderRadius: radiusVars["--radius-container"],
    boxShadow: shadowVars["--shadow-low"],
    overflow: "hidden",
  },
  panelContent: {
    display: "flex",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-6"],
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-3"],
    maxWidth: `min(960px, calc(100dvw - ${spacingVars["--spacing-4"]}))`,
    boxSizing: "border-box",
    overflowY: "auto",
    overscrollBehavior: "contain",
  },
  menuWrapper: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 300,
    minWidth: 0,
  },
  featured: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 200,
    borderRadius: radiusVars["--radius-container"],
    backgroundColor: colorVars["--color-background-muted"],
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
  drawerSection: {
    display: "flex",
    flexDirection: "column",
  },
  drawerHeader: {
    justifyContent: "space-between",
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
  },
  drawerItems: {
    overflow: { default: "visible", [TRANSITIONING]: "hidden" },
    height: {
      default: "var(--collapsible-panel-height)",
      [TRANSITIONING]: 0,
    },
    transitionProperty: "height",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  drawerFeatured: {
    marginBlockStart: spacingVars["--spacing-2"],
    marginInlineStart: spacingVars["--spacing-6"],
    borderRadius: radiusVars["--radius-container"],
    backgroundColor: colorVars["--color-background-muted"],
    overflow: "hidden",
  },
  contents: { display: "contents" },
});

const ONLY_ITEM = "panel";

const PORTAL_ATTRIBUTE = "data-top-nav-mega-menu";

const Trigger = Html.ref("TopNavMegaMenu.trigger", "button");
const Panel = Html.ref("TopNavMegaMenu.panel", "div");
const RestoreActionFocus = Command.make(
  "TopNavMegaMenu.RestoreActionFocus",
  { args: { focusKey: Schema.String } },
  ({ focusKey }) =>
    Effect.gen(function* () {
      const refs = yield* Renderer.Refs;
      const trigger = yield* refs.lookup(Trigger.at(focusKey));
      const panel = yield* refs.lookup(Panel.at(focusKey));
      if (Option.isNone(trigger)) return;
      const node = trigger.value;
      const document = node.ownerDocument;
      const window = document.defaultView;
      if (window === null) return;
      yield* Effect.promise(
        () =>
          new Promise<void>((resolve) => {
            window.requestAnimationFrame(() => {
              resolve();
            });
          }),
      );
      const active = document.activeElement;
      if (
        active === document.body ||
        (Option.isSome(panel) && panel.value.contains(active))
      ) {
        node.focus({ preventScroll: true });
      }
    }),
);

const MegaMenuMessage = UiSchema.TaggedEnum({
  RequestedOpenMegaMenu: {},
  RequestedCloseMegaMenu: {},
  PressedAction: {},
  OpenedAnotherMegaMenu: {},
});

/**
 * Another mega menu's panel entering the top layer. Astryx's panels are `auto`
 * popovers, which the browser shows one at a time; the kit's are `manual`.
 */
const AnotherOpens = Mount.makeStream(
  "TopNavMegaMenu.AnotherOpens",
  {},
  (portal: HTMLElement) =>
    Stream.fromEventListener<ToggleEvent>(
      portal.ownerDocument,
      "beforetoggle",
      { capture: true },
    ).pipe(
      Stream.filter(
        ({ target, newState }) =>
          newState === "open" &&
          target !== portal &&
          target instanceof Element &&
          target.hasAttribute(PORTAL_ATTRIBUTE),
      ),
    ),
);

const { value: _value, ...menuPropsFields } =
  KitNavigationMenu.NavigationMenuProps.fields;

const OpenEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

const HeldMegaMenu = Html.component({
  name: "AstryxTopNavMegaMenu",
  props: Schema.Struct({ ...menuPropsFields, focusKey: Schema.String }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: MegaMenuMessage,
  events: OpenEvents,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: {
    PressedAction: ($) =>
      $.model.open
        ? $.evolve({ open: false })
            .emit(OpenEvents.ChangedOpen({ open: false }))
            .run(
              RestoreActionFocus.make({ focusKey: $.props.focusKey }).pipe(
                Command.asNoop,
              ),
            )
        : $.model,
    RequestedOpenMegaMenu: ($) =>
      $.model.open
        ? $.model
        : $.evolve({ open: true }).emit(OpenEvents.ChangedOpen({ open: true })),
    RequestedCloseMegaMenu: ($) =>
      $.model.open
        ? $.evolve({ open: false }).emit(
            OpenEvents.ChangedOpen({ open: false }),
          )
        : $.model,
    OpenedAnotherMegaMenu: ($) =>
      $.model.open
        ? $.evolve({ open: false }).emit(
            OpenEvents.ChangedOpen({ open: false }),
          )
        : $.model,
  },
  parts: (p, model) =>
    p.child(KitNavigationMenu.NavigationMenu, {
      props: { ...p.props, value: model.open ? ONLY_ITEM : null },
      onEmit: {
        RequestedOpen: () => MegaMenuMessage.RequestedOpenMegaMenu(),
        RequestedClose: () => MegaMenuMessage.RequestedCloseMegaMenu(),
        Settled: () => undefined,
      },
      parts: (menu) => ({
        ...menu,
        focusTrigger: p.part("button", (button) =>
          button.ref(Trigger.at(p.props.focusKey)),
        ),
        popup: p.part(menu.popup, (panel) =>
          panel.ref(Panel.at(p.props.focusKey)),
        ),
        action: p.part("button", (button) =>
          button.on("click", MegaMenuMessage.PressedAction()),
        ),
        portal: p.part(menu.portal, (b) =>
          b.onMount(
            AnotherOpens().pipe(
              Mount.map(() => MegaMenuMessage.OpenedAnotherMegaMenu()),
            ),
          ),
        ),
      }),
    }),
});

const DrawerMenuMessage = UiSchema.TaggedEnum({
  ToggledDrawerMenu: { open: Schema.Boolean },
});

const HeldDrawerMenu = Html.component({
  name: "AstryxTopNavMegaMenuDrawer",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: DrawerMenuMessage,
  events: OpenEvents,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) =>
    open === $.model.open
      ? $.model
      : $.evolve({ open }).emit(OpenEvents.ChangedOpen({ open })),
  parts: (p, model) =>
    p.child(KitCollapsible.Collapsible, {
      props: { open: model.open },
      onEmit: {
        Toggled: ({ open }) => DrawerMenuMessage.ToggledDrawerMenu({ open }),
        Settled: () => undefined,
      },
      parts: (collapsible) => collapsible,
    }),
});

type MenuParts = Parameters<
  NonNullable<Parameters<typeof HeldMegaMenu>[1]["view"]>
>[0];

/** What an item needs of the mega menu it is in. */
export interface TopNavMegaMenuPanel {
  /** Where the panel draws: the popup, or `AppShell`'s phone drawer. */
  readonly renderMode: "default" | "drawer-content";
  /** The kit's `link` part, which closes the popup on a press. */
  readonly link?: MenuParts["link"] | undefined;
  readonly action?: View.Part<"button", []> | undefined;
}

/** A slot's content, or a function of the panel that draws it. */
export type TopNavMegaMenuSlot<M, R = never> =
  | View.Input<M, R>
  | ((panel: TopNavMegaMenuPanel) => View.Input<M, R>);

/** The props that draw the mega menu, with Astryx's names and values. */
export interface TopNavMegaMenuLookProps<M, R = never> {
  /** The trigger's text, and the panel's accessible name. */
  readonly label: string;
  /** Typically `TopNavMegaMenuItem`s, in two columns. */
  readonly items?: TopNavMegaMenuSlot<M, R> | undefined;
  /**
   * After the items, or below them where the panel is too narrow for both;
   * typically a `TopNavMegaMenuFeaturedCard`.
   */
  readonly featured?: TopNavMegaMenuSlot<M, R> | undefined;
  /** Milliseconds the pointer rests on the trigger before it opens; 150. */
  readonly delay?: number | undefined;
  /** Milliseconds after the pointer leaves before it closes; 250. */
  readonly hideDelay?: number | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  /** Its `TopNav`'s render mode. */
  readonly renderMode?: TopNavRenderMode | undefined;
  /** StyleX styles merged after the trigger's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface TopNavMegaMenuProps<
  M,
  R = never,
> extends TopNavMegaMenuLookProps<M, R> {
  /** `label` by default. */
  readonly key?: string | undefined;
  /** The `id` of the `TopNav` the panel opens below; the trigger by default. */
  readonly anchor?: string | undefined;
  /** How the panel lines up with `anchor`; `start` by default. */
  readonly align?: "start" | "center" | "end" | undefined;
}

export const TopNavMegaMenuOmittedProps = {} satisfies OmittedProps;

/**
 * A nav item that opens a panel of links below it, on hover or a press.
 * Returns `undefined` in the phone bar, whose drawer holds it.
 */
export const TopNavMegaMenu = <M, R = never>(
  h: Html.H<M>,
  props: TopNavMegaMenuProps<M, R>,
): View.Child<M, Types.NoInfer<R>> | undefined => {
  if (props.renderMode === "drawer-content") return drawerMenu(h, props);
  return props.renderMode === undefined || props.renderMode === "default"
    ? popupMenu(h, props)
    : undefined;
};

const slot = <M, R>(
  content: TopNavMegaMenuSlot<M, R> | undefined,
  panel: TopNavMegaMenuPanel,
): View.Input<M, R> =>
  typeof content === "function" ? content(panel) : content;

const popupMenu = <M, R>(h: Html.H<M>, props: TopNavMegaMenuProps<M, R>) => {
  const focusKey = h.id("mega-menu", props.key ?? props.label);
  return HeldMegaMenu(h, {
    key: props.key ?? props.label,
    onEmit: { ChangedOpen: ({ open }) => props.onOpenChange?.(open) },
    props: {
      focusKey,
      side: "bottom",
      align: props.align ?? "start",
      anchor: props.anchor,
      collisionPadding: layerGutter(scopeOf(h)),
      collisionAvoidance: {
        side: scopeOf(h).layerInset === undefined ? "none" : "flip",
        align: "shift",
        fallbackAxisSide: "none",
      },
      delay: props.delay ?? 150,
      closeDelay: props.hideDelay ?? 250,
    },
    view: (menu) => {
      const panel = {
        renderMode: "default",
        link: menu.link,
        action: menu.action,
      } as const;
      const items = slot(props.items, panel);
      const featured = slot(props.featured, panel);
      // The `TopNav` around it is the landmark, and a list of one is no list.
      return menu
        .root(withStyleX(elementOf(h, "nav"), styles.contents))
        .attr("role", "presentation")
        .children(
          menu
            .list(withStyleX(elementOf(h, "ul"), styles.contents))
            .attr("role", "presentation")
            .children(
              menu
                .item(withStyleX(elementOf(h, "li"), styles.contents))
                .attr("role", "presentation")
                .children(
                  withStyleX(
                    withThemeProps(
                      menu.trigger({
                        element: menu.focusTrigger(elementOf(h, "button")),
                        value: ONLY_ITEM,
                      }),
                      "top-nav-mega-menu",
                      {},
                    ),
                    [
                      focusOutlineStyles.focusVisible,
                      styles.trigger,
                      menu.open && styles.triggerOpen,
                      props.xstyle,
                    ],
                  ).children(props.label, chevron(h, menu.open)),
                ),
            ),
          menu.portal(elementOf(h, "div").attr(PORTAL_ATTRIBUTE, ""))?.children(
            menu
              .positioner(
                withStyleX(elementOf(h, "div"), [
                  layerTextReset.reset,
                  popoverPositionerStyles.base,
                ]),
              )
              .children(
                menu
                  .popup(
                    withStyleX(elementOf(h, "div"), [
                      styles.panel,
                      styles.panelContainer,
                    ]),
                  )
                  .attr("role", "group")
                  .attr("aria-label", props.label)
                  .children(
                    withStyleX(
                      elementOf(h, "div"),
                      styles.panelContent,
                    ).children(
                      isRenderable(items)
                        ? Grid(h, {
                            columns: 2,
                            gap: 2,
                            xstyle: styles.menuWrapper,
                          }).children(items)
                        : null,
                      isRenderable(featured)
                        ? withStyleX(
                            elementOf(h, "div"),
                            styles.featured,
                          ).children(featured)
                        : null,
                    ),
                  ),
              ),
          ),
        );
    },
  });
};

const drawerMenu = <M, R>(h: Html.H<M>, props: TopNavMegaMenuProps<M, R>) =>
  HeldDrawerMenu(h, {
    key: props.key ?? props.label,
    onEmit: { ChangedOpen: ({ open }) => props.onOpenChange?.(open) },
    view: (collapsible) => {
      const panel = { renderMode: "drawer-content" } as const;
      const featured = slot(props.featured, panel);
      return withStyleX(elementOf(h, "div"), styles.drawerSection).children(
        withStyleX(
          withThemeProps(
            collapsible.trigger(elementOf(h, "button")),
            "top-nav-mega-menu",
            { mode: "drawer" },
          ),
          [
            focusOutlineStyles.focusVisible,
            navItemStyles.item,
            interactionOverlayStyles.backgroundColor,
            styles.drawerHeader,
            props.xstyle,
          ],
        )
          .onMount(PressFeedback())
          .children(props.label, chevron(h, collapsible.open)),
        collapsible
          .panel(withStyleX(elementOf(h, "div"), styles.drawerItems))
          ?.children(
            slot(props.items, panel),
            isRenderable(featured)
              ? withStyleX(elementOf(h, "div"), styles.drawerFeatured).children(
                  featured,
                )
              : null,
          ),
      );
    },
  });

const chevron = <M>(h: Html.H<M>, isOpen: boolean) =>
  Icon(h, {
    icon: "chevronDown",
    size: "sm",
    color: "inherit",
    xstyle: [styles.chevron, isOpen && styles.chevronOpen],
  });
