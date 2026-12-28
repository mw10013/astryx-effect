// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The scroll position of a conversation, after Astryx 0.7.35
 * `Chat/useChatStreamScroll.ts`. The browser's own scroll anchoring is off,
 * since it does nothing at the top, where older messages arrive.
 *
 * A position that is not the last one written or seen is the reader's move, by
 * whatever means, except one up that lands on the end: the browser moves there
 * when the content shrinks.
 */

import { hasNewLastMessage } from "./chatMessageIds.ts";
import { type ChatSpring, type SpringState, springStep } from "./chatSpring.ts";

export const CHAT_VIEWPORT_ATTR = "data-chat-viewport";
export const CHAT_DOCK_ATTR = "data-chat-dock";
export const CHAT_MESSAGE_ID_ATTR = "data-message-id";

export type ChatScrollBehavior = "spring" | "instant";

export interface ChatScrollerOptions extends ChatSpring {
  readonly conversationId: string | undefined;
  readonly scrollContainer: "page" | { readonly selector: string } | undefined;
  readonly isEnabled: boolean;
  readonly lockThreshold: number;
  readonly buttonThreshold: number;
}

export interface ChatPlace {
  readonly isFollowing: boolean;
  readonly isScrolledUp: boolean;
  readonly hasNewMessages: boolean;
}

interface Seen {
  readonly element: Element;
  /** From the top of the view. */
  readonly top: number;
}

// The scroll height is rounded, so the end can be up to a pixel away.
const END = 1;
// A tab that comes back from the background sends one long frame.
const MAX_FRAME_MS = 100;

const scrollerOf = (
  content: HTMLElement,
  container: ChatScrollerOptions["scrollContainer"],
): HTMLElement => {
  const page = document.documentElement;
  if (container === "page") return page;
  return (
    content.parentElement?.closest<HTMLElement>(
      container?.selector ?? `[${CHAT_VIEWPORT_ATTR}]`,
    ) ?? page
  );
};

const MESSAGE = `[${CHAT_MESSAGE_ID_ATTR}]`;
const OUT_OF_FLOW = new Set(["absolute", "fixed", "sticky"]);
const SCROLLS = new Set(["auto", "scroll"]);

/**
 * The elements in view, topmost first. One that the view's top cuts through
 * comes after what is visible inside it, since it can grow above the view.
 */
const elementsBetween = (
  parent: Element,
  top: number,
  bottom: number,
): readonly Seen[] => {
  const seen: Seen[] = [];
  for (const element of parent.children) {
    if (!(element instanceof HTMLElement)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.height > 0 && rect.bottom <= top) continue;
    if (rect.height > 0 && rect.top >= bottom) break;
    const { display, position, overflowY } = getComputedStyle(element);
    if (display === "contents") {
      seen.push(...elementsBetween(element, top, bottom));
      continue;
    }
    // What moves by itself is no measure of what the messages do.
    if (
      rect.height === 0 ||
      OUT_OF_FLOW.has(position) ||
      element.getAnimations().length > 0
    )
      continue;
    const hasMessages = element.querySelector(MESSAGE) !== null;
    if (hasMessages || (rect.top < top && !SCROLLS.has(overflowY)))
      seen.push(...elementsBetween(element, top, bottom));
    if (!hasMessages) seen.push({ element, top: rect.top - top });
  }
  return seen;
};

/** Messages first: older ones arrive under a button or a spinner above them. */
const elementsInView = (content: Element, top: number, bottom: number) => {
  const seen = elementsBetween(content, top, bottom);
  const isInMessage = ({ element }: Seen) => element.closest(MESSAGE) !== null;
  return [
    ...seen.filter(isInMessage),
    ...seen.filter((item) => !isInMessage(item)),
  ];
};

export const makeChatScroller = (
  content: HTMLElement,
  initial: ChatScrollerOptions,
  report: (place: ChatPlace) => void,
) => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let options = initial;
  let scroller = scrollerOf(content, options.scrollContainer);
  let messageIds: readonly string[] = [];
  let hasOpened = false;
  let position = scroller.scrollTop;
  let height = scroller.clientHeight;
  let inView: readonly Seen[] = [];
  let spring: SpringState | undefined;
  let steppedAt = 0;
  let frame = 0;
  let isFollowing = true;
  let hasNewMessages = false;
  let reported: ChatPlace = {
    isFollowing: true,
    isScrolledUp: false,
    hasNewMessages: false,
  };

  const isHidden = () =>
    scroller.clientHeight === 0 || content.getClientRects().length === 0;
  const fromEnd = () =>
    scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
  const viewTop = () =>
    scroller === document.documentElement
      ? 0
      : scroller.getBoundingClientRect().top + scroller.clientTop;
  const topOf = (element: Element) =>
    element.getBoundingClientRect().top - viewTop();

  const write = (top: number) => {
    scroller.scrollTo({ top, behavior: "instant" });
    position = scroller.scrollTop;
  };

  const rest = () => {
    cancelAnimationFrame(frame);
    spring = undefined;
  };

  const readMove = () => {
    const moved = scroller.scrollTop - position;
    if (moved === 0) return;
    position += moved;
    const distance = fromEnd();
    if (moved < 0 && distance <= END) {
      isFollowing = true;
      return;
    }
    inView = inView.map(({ element, top }) => ({ element, top: top - moved }));
    if (spring !== undefined) spring = { ...spring, position };
    if (moved < 0) {
      isFollowing = false;
      rest();
    } else if (distance <= options.lockThreshold) isFollowing = true;
  };

  const keepInView = () => {
    const kept = inView.find(
      ({ element }) =>
        content.contains(element) && element.getClientRects().length > 0,
    );
    if (kept === undefined) return;
    const shift = topOf(kept.element) - kept.top;
    if (Math.abs(shift) < 0.5) return;
    write(position + shift);
    if (spring !== undefined)
      spring = { ...spring, position: spring.position + shift };
  };

  const settle = () => {
    const top = viewTop();
    inView = elementsInView(content, top, top + scroller.clientHeight);
    hasNewMessages &&= !isFollowing;
    const isScrolledUp = !isFollowing && fromEnd() > options.buttonThreshold;
    if (
      isFollowing === reported.isFollowing &&
      isScrolledUp === reported.isScrolledUp &&
      hasNewMessages === reported.hasNewMessages
    )
      return;
    reported = { isFollowing, isScrolledUp, hasNewMessages };
    report(reported);
  };

  const step = (now: number) => {
    if (isHidden()) {
      rest();
      return;
    }
    readMove();
    keepInView();
    if (spring !== undefined) {
      const target = scroller.scrollHeight - scroller.clientHeight;
      spring = springStep(
        spring,
        target,
        Math.min(Math.max(now - steppedAt, 1), MAX_FRAME_MS),
        options,
      );
      steppedAt = now;
      write(spring.position);
      if (spring.position === target) rest();
      else frame = requestAnimationFrame(step);
    }
    settle();
  };

  const goToEnd = (behavior: ChatScrollBehavior) => {
    if (behavior === "instant" || !hasOpened || reducedMotion.matches) {
      rest();
      write(scroller.scrollHeight);
    } else if (spring === undefined) {
      spring = { position, pixelsPerFrame: 0 };
      steppedAt = performance.now();
      frame = requestAnimationFrame(step);
    }
  };

  // `scroll-padding` would do this too, but it also moves the messages each
  // time the reader focuses or types in the dock.
  const showAboveDock = ({ target }: FocusEvent) => {
    const dock = content.parentElement?.querySelector(
      `:scope > [${CHAT_DOCK_ATTR}]`,
    );
    if (
      dock === null ||
      dock === undefined ||
      !(target instanceof Element) ||
      !target.matches(":focus-visible")
    )
      return;
    const covered =
      target.getBoundingClientRect().bottom - dock.getBoundingClientRect().top;
    const top = Math.min(covered, topOf(target));
    if (top <= 0) return;
    scroller.scrollBy({ top, behavior: "instant" });
    onScroll();
  };

  const sync = () => {
    if (isHidden()) return;
    readMove();
    keepInView();
    const isResized = scroller.clientHeight !== height;
    height = scroller.clientHeight;
    const distance = fromEnd();
    if (!options.isEnabled && hasOpened && spring === undefined)
      isFollowing = distance <= options.lockThreshold;
    else if (distance <= END) isFollowing = true;
    else if (isFollowing) goToEnd(isResized ? "instant" : "spring");
    hasOpened ||=
      messageIds.length > 0 || scroller.scrollHeight > scroller.clientHeight;
    settle();
  };

  const readMessages = () => {
    const ids = Array.from(
      content.querySelectorAll(MESSAGE),
      (message) => message.getAttribute(CHAT_MESSAGE_ID_ATTR) ?? "",
    );
    hasNewMessages ||= hasNewLastMessage(messageIds, ids);
    messageIds = ids;
  };

  const onScroll = () => {
    if (isHidden()) return;
    readMove();
    keepInView();
    settle();
  };

  const sizes = new ResizeObserver(sync);
  const outside = new MutationObserver(() => {
    watchOutside();
  });
  // Whatever is drawn before or after the messages moves the end.
  const watchOutside = () => {
    sizes.disconnect();
    outside.disconnect();
    sizes.observe(scroller);
    let inner: Element = content;
    while (inner !== scroller && inner.parentElement !== null) {
      const parent = inner.parentElement;
      for (const child of parent.children)
        sizes.observe(child, { box: "border-box" });
      outside.observe(parent, { childList: true });
      inner = parent;
    }
  };
  const inside = new MutationObserver(() => {
    readMessages();
    sync();
  });

  let bound = new AbortController();
  const bind = () => {
    const { signal } = bound;
    const { style } = scroller;
    const { overflowAnchor } = style;
    style.overflowAnchor = "none";
    signal.addEventListener("abort", () => {
      style.overflowAnchor = overflowAnchor;
    });
    const target = scroller === document.documentElement ? document : scroller;
    target.addEventListener("scroll", onScroll, { signal, passive: true });
    addEventListener("resize", sync, { signal });
    watchOutside();
  };

  bind();
  content.addEventListener("focusin", showAboveDock);
  inside.observe(content, { childList: true, subtree: true });
  readMessages();
  sync();

  return {
    update: (next: ChatScrollerOptions) => {
      const isOpened = next.conversationId !== options.conversationId;
      options = next;
      const found = scrollerOf(content, options.scrollContainer);
      if (isOpened || found !== scroller) {
        rest();
        inView = [];
      }
      if (found !== scroller) {
        bound.abort();
        bound = new AbortController();
        scroller = found;
        bind();
        position = scroller.scrollTop;
      }
      if (isOpened) {
        position = scroller.scrollTop;
        messageIds = [];
        hasNewMessages = false;
        hasOpened = false;
        isFollowing = true;
      }
      readMessages();
      sync();
    },
    toEnd: (behavior: ChatScrollBehavior) => {
      if (isHidden()) return;
      isFollowing = true;
      goToEnd(behavior);
      settle();
    },
    toMessage: (id: string) => {
      const message = content.querySelector(
        `[${CHAT_MESSAGE_ID_ATTR}="${CSS.escape(id)}"]`,
      );
      if (message === null || isHidden()) return;
      rest();
      const { scrollMarginTop } = getComputedStyle(message);
      write(
        scroller.scrollTop +
          topOf(message) -
          (Number(scrollMarginTop.replace("px", "")) || 0),
      );
      hasOpened = true;
      isFollowing = fromEnd() <= options.lockThreshold;
      settle();
    },
    stop: () => {
      rest();
      bound.abort();
      content.removeEventListener("focusin", showAboveDock);
      sizes.disconnect();
      outside.disconnect();
      inside.disconnect();
    },
  };
};
