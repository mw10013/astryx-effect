// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatLayout`, ported from Astryx 0.7.35 `Chat/ChatLayout.tsx`: a
 * conversation with a composer docked under it, on `ChatStreamScroll`, which
 * owns the scrolling. The styles are copied, since Astryx keeps them private.
 *
 * Differs from Astryx: the dock is sticky with every `scrollContainer`.
 * `scrollButton` is a function of the reader's place.
 *
 * Left out: the dock moving in step with Chrome's keyboard on Android, and the
 * composer taking focus without Safari scrolling the page.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Types from "effect/Types";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as VirtualKeyboard from "effect/ui/kit/VirtualKeyboard";
import * as Mount from "effect/ui/Mount";
import type * as Renderer from "effect/ui/Renderer";
import type * as View from "effect/ui/View";

import { ChatLayoutScrollButton } from "./ChatLayoutScrollButton.ts";
import type { ChatDensity } from "./chatMessageLook.ts";
import {
  type ChatScrollContainer,
  ChatStreamScroll,
} from "./ChatStreamScroll.ts";
import { focusMoves } from "./focusMounts.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

const KEYBOARD_LIFT = "--_chat-keyboard-lift";
const LIFT = `var(${KEYBOARD_LIFT}, 0px)`;

// Copied from Astryx 0.7.35 `Chat/ChatLayout.tsx`.
const styles = stylex.create({
  root: {
    position: "relative",
    containerType: "inline-size",
    minHeight: 0,
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  rootScrollable: {
    overflowY: "auto",
    overflowX: "hidden",
  },
  messageArea: {
    display: "flex",
    flexDirection: "column",
    marginInline: "auto",
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: "auto",
    paddingBlockEnd: `calc(${spacingVars["--spacing-6"]} + ${LIFT})`,
    width: "100%",
    maxWidth: "100%",
    paddingInline: 0,
  },
  messageAreaSpacious: {
    maxWidth: 800,
    paddingInline: spacingVars["--spacing-4"],
  },
  emptyState: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    minHeight: 200,
  },
  dockContainer: {
    position: "sticky",
    bottom: LIFT,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    zIndex: 0,
    isolation: "isolate",
    pointerEvents: "none",
    flexShrink: 0,
  },
  blurLayer: {
    position: "absolute",
    // Under the scroll button, which Astryx's blurs when the composer is low.
    zIndex: -1,
    bottom: 0,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    pointerEvents: "none",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
  },
  dock: {
    position: "relative",
    zIndex: 1,
    pointerEvents: "auto",
  },
  dockInner: {
    marginInline: "auto",
    width: "100%",
    maxWidth: "100%",
  },
  dockInnerSpacious: {
    maxWidth: 800,
  },
});

const blurStyles = stylex.create({
  compact: {
    height: 80,
    maskImage: "linear-gradient(to bottom, transparent, black 24px)",
    WebkitMaskImage: "linear-gradient(to bottom, transparent, black 24px)",
  },
  balanced: {
    height: 100,
    maskImage: "linear-gradient(to bottom, transparent, black 36px)",
    WebkitMaskImage: "linear-gradient(to bottom, transparent, black 36px)",
  },
  spacious: {
    height: 120,
    maskImage: "linear-gradient(to bottom, transparent, black 48px)",
    WebkitMaskImage: "linear-gradient(to bottom, transparent, black 48px)",
  },
});

const dockStyles = stylex.create({
  compact: {
    paddingInline: spacingVars["--spacing-2"],
    paddingBlockEnd: spacingVars["--spacing-2"],
  },
  balanced: {
    paddingInline: spacingVars["--spacing-3"],
    paddingBlockEnd: spacingVars["--spacing-3"],
  },
  spacious: {
    paddingInline: spacingVars["--spacing-4"],
    paddingBlockEnd: spacingVars["--spacing-3"],
  },
});

const liftDock = (layout: HTMLElement, band: VirtualKeyboard.Band | null) => {
  const dock = layout.lastElementChild;
  if (!(dock instanceof HTMLElement)) return;
  if (band === null || !layout.matches(":focus-within")) {
    layout.style.removeProperty(KEYBOARD_LIFT);
    return;
  }
  // Without the messages' padding the browser would move the scroll position,
  // so only the dock goes back while it is measured.
  dock.style.bottom = "0px";
  const covered = dock.getBoundingClientRect().bottom - band.bottom;
  dock.style.removeProperty("bottom");
  const room = layout.clientHeight - dock.offsetHeight;
  layout.style.setProperty(
    KEYBOARD_LIFT,
    `${String(Math.max(0, Math.ceil(Math.min(covered, room))))}px`,
  );
};

/** Each time the layout's place against the keyboard may have changed. */
const placeMoves = (layout: HTMLElement) =>
  Stream.merge(
    focusMoves(layout),
    Stream.fromEventListener<Event>(document, "scroll", {
      capture: true,
    }).pipe(
      Stream.filter(
        ({ target }) =>
          target !== layout &&
          target instanceof Node &&
          target.contains(layout),
      ),
    ),
  );

const LiftOverKeyboard = Mount.makeStream(
  "Astryx.LiftOverKeyboard",
  {},
  (layout: HTMLElement) =>
    VirtualKeyboard.watch(layout).pipe(
      Stream.switchMap((band) =>
        Stream.merge(
          Stream.succeed(band),
          band === null
            ? Stream.empty
            : placeMoves(layout).pipe(Stream.map(() => band)),
        ),
      ),
      Stream.map((band) => {
        liftDock(layout, band);
        return Component.noop;
      }),
      Stream.ensuring(
        Effect.sync(() => layout.style.removeProperty(KEYBOARD_LIFT)),
      ),
    ),
);

/** What a `scrollButton` of the app's own is drawn from. */
export interface ChatLayoutScroll<M> {
  /** Whether the reader is at the end, which then stays in view. */
  readonly isFollowing: boolean;
  readonly isScrolledUp: boolean;
  /** Whether a message arrived since the reader left the end. */
  readonly hasNewMessages: boolean;
  /** Makes a button scroll to the end. */
  readonly toEnd: (button: ElementOf<M, "button">) => ElementOf<M, "button">;
}

export interface ChatLayoutProps<M, R = never> {
  /** Two layouts under one parent each need one. */
  readonly key?: string | undefined;
  /** Tells conversations apart: another one opens at its end. */
  readonly conversationId?: string | undefined;
  /** Docked under the messages, on a blurred strip. */
  readonly composer: View.Input<M, R>;
  /**
   * Drawn while `children` is empty. A `ChatMessageList` never is: pass none
   * until the first message, or give the list its own.
   */
  readonly emptyState?: View.Input<M, R> | undefined;
  /** In place of the `ChatLayoutScrollButton`; `null` draws none. */
  readonly scrollButton?:
    | ((scroll: ChatLayoutScroll<M>) => View.Input<M, R>)
    | null
    | undefined;
  /**
   * What scrolls, when it isn't the layout itself. The layout must reach its
   * bottom: give it a `min-height` when the page scrolls.
   */
  readonly scrollContainer?: ChatScrollContainer | undefined;
  /**
   * `balanced` by default: the dock's padding, its blur, and in `spacious` a
   * column 800px wide. The list has its own.
   */
  readonly density?: ChatDensity | undefined;
  /** The app's ref for `ScrollChatToEnd` and `ScrollChatToMessage`. */
  readonly messagesRef?: Renderer.Ref<HTMLDivElement> | undefined;
  /** StyleX styles merged after the layout's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatLayoutOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the messages.",
  },
  scrollRef: {
    rule: "react-runtime",
    reason: "A React ref; `scrollContainer` names what scrolls.",
  },
} satisfies OmittedProps;

/**
 * A whole chat: `children`, usually a `ChatMessageList` whose messages have a
 * `messageId`, above the `composer`.
 * It scrolls itself in a parent with a height, as a flex child or with a
 * height of its own.
 */
export const ChatLayout = <M, R = never>(
  h: Html.H<M>,
  props: ChatLayoutProps<M, R>,
  children: View.Input<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const { scrollContainer, messagesRef, scrollButton } = props;
  const density = props.density ?? "balanced";
  const isSpacious = density === "spacious";
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  return ChatStreamScroll(h, {
    key: props.key,
    props: {
      conversationId: props.conversationId,
      scrollContainer,
    },
    view: (scroll) => {
      const root = withStyleX(
        withThemeProps(elementOf(h, "div"), "chat-layout", { density }),
        [
          styles.root,
          scrollContainer === undefined && styles.rootScrollable,
          props.xstyle,
        ],
      );
      const messages = scroll.content(
        div([styles.messageArea, isSpacious && styles.messageAreaSpacious]),
      );
      return (scrollContainer === undefined ? scroll.viewport(root) : root)
        .onMount(LiftOverKeyboard())
        .children(
          (messagesRef === undefined
            ? messages
            : messages.ref(messagesRef)
          ).children(
            isRenderable(children) || !isRenderable(props.emptyState)
              ? children
              : div(styles.emptyState).children(props.emptyState),
          ),
          scroll.dock(div(styles.dockContainer)).children(
            scrollButton === undefined
              ? ChatLayoutScrollButton(h, {
                  isVisible: scroll.isScrolledUp || scroll.hasNewMessages,
                  label: scroll.hasNewMessages ? "New messages" : undefined,
                  element: scroll.toEnd(elementOf(h, "button")),
                })
              : scrollButton?.(scroll),
            div([styles.blurLayer, blurStyles[density]]),
            div([styles.dock, dockStyles[density]]).children(
              div([
                styles.dockInner,
                isSpacious && styles.dockInnerSpacious,
              ]).children(props.composer),
            ),
          ),
        );
    },
  });
};
