// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The scroll position of a conversation, after Astryx 0.7.35
 * `Chat/useChatStreamScroll.ts`: it follows the end, or keeps the first
 * visible message where it is, and it alone writes the position. The browser's
 * own scroll anchoring is off, since it does nothing at the top, where older
 * messages arrive.
 *
 * Any move up that this did not make, and that did not end at the bottom, is
 * the reader's and stops the following: wheel, touch, scrollbar, keys, find in
 * page.
 */

import { type ChatSpring, type SpringState, springStep } from "./chatSpring.ts";

/** Marks the element that scrolls, when the component draws it. */
export const CHAT_VIEWPORT = "data-chat-viewport";
/** Holds a message's id on its element. */
export const CHAT_MESSAGE_ID = "data-message-id";

export type ChatScrollBehavior = "spring" | "instant";

export interface ChatScrollerOptions extends ChatSpring {
  readonly conversationId: string | undefined;
  readonly scrollContainer: "page" | { readonly selector: string } | undefined;
  readonly isEnabled: boolean;
  readonly lockThreshold: number;
  readonly buttonThreshold: number;
}

export interface ChatPlace {
  /** Whether the end stays in view as the conversation grows. */
  readonly isFollowing: boolean;
  /** Whether the reader is farther from the end than the threshold. */
  readonly isScrolledUp: boolean;
}

// The scroll height is rounded, so the end can be up to a pixel away.
const END = 1;
// A tab that comes back from the background sends one long frame.
const MAX_FRAME_MS = 100;
// A wheel or a finger scrolls some time after its event.
const INPUT_MS = 100;

const scrollerOf = (
  content: HTMLElement,
  container: ChatScrollerOptions["scrollContainer"],
): Element => {
  const page = document.scrollingElement ?? document.documentElement;
  if (container === "page") return page;
  return content.closest(container?.selector ?? `[${CHAT_VIEWPORT}]`) ?? page;
};

export const makeChatScroller = (
  content: HTMLElement,
  initial: ChatScrollerOptions,
  report: (place: ChatPlace) => void,
) => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let options = initial;
  let scroller = scrollerOf(content, options.scrollContainer);
  let isFollowing = true;
  // Until the first messages overflow, the end is jumped to.
  let isPlaced = false;
  let seen = scroller.scrollTop;
  let height = scroller.clientHeight;
  let visible: readonly { readonly id: string; readonly top: number }[] = [];
  let spring: SpringState | undefined;
  let steppedAt = 0;
  let frame = 0;
  // While the reader's own scroll is on its way, a write would undo it.
  let isHeld = false;
  let release: ReturnType<typeof setTimeout> | undefined;
  let reported: ChatPlace = { isFollowing: true, isScrolledUp: false };

  const isHidden = () =>
    scroller.clientHeight === 0 || content.getClientRects().length === 0;
  const fromEnd = () =>
    scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
  const viewTop = () =>
    scroller === document.scrollingElement
      ? 0
      : scroller.getBoundingClientRect().top + scroller.clientTop;
  const topOf = (message: Element) =>
    message.getBoundingClientRect().top - viewTop();
  const messageOf = (id: string) =>
    content.querySelector(`[${CHAT_MESSAGE_ID}="${CSS.escape(id)}"]`);

  const write = (top: number) => {
    scroller.scrollTo({ top, behavior: "instant" });
    seen = scroller.scrollTop;
  };

  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    spring = undefined;
  };

  const rememberVisible = () => {
    const messages = [...content.querySelectorAll(`[${CHAT_MESSAGE_ID}]`)];
    const top = viewTop();
    let from = 0;
    let to = messages.length;
    while (from < to) {
      const middle = Math.floor((from + to) / 2);
      if ((messages[middle]?.getBoundingClientRect().bottom ?? 0) > top)
        to = middle;
      else from = middle + 1;
    }
    const found = [];
    for (const message of messages.slice(from)) {
      const offset = topOf(message);
      if (offset >= scroller.clientHeight) break;
      found.push({
        id: message.getAttribute(CHAT_MESSAGE_ID) ?? "",
        top: offset,
      });
    }
    visible = found;
  };

  const keepVisible = () => {
    for (const { id, top } of visible) {
      const message = messageOf(id);
      if (message === null) continue;
      const shift = topOf(message) - top;
      if (Math.abs(shift) < 0.5) return;
      write(seen + shift);
      if (spring !== undefined)
        spring = { ...spring, position: spring.position + shift };
      return;
    }
  };

  const readMove = () => {
    const top = scroller.scrollTop;
    if (top === seen) return;
    const isUp = top < seen;
    seen = top;
    if (spring !== undefined) spring = { ...spring, position: top };
    const distance = fromEnd();
    if (distance <= END || (!isUp && distance <= options.lockThreshold))
      isFollowing = true;
    else if (isUp) {
      isFollowing = false;
      rest();
    }
  };

  const settle = () => {
    rememberVisible();
    const isScrolledUp = !isFollowing && fromEnd() > options.buttonThreshold;
    if (
      isFollowing === reported.isFollowing &&
      isScrolledUp === reported.isScrolledUp
    )
      return;
    reported = { isFollowing, isScrolledUp };
    report(reported);
  };

  const step = (now: number) => {
    frame = 0;
    if (isHidden()) {
      rest();
      return;
    }
    readMove();
    keepVisible();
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
    if (behavior === "instant" || !isPlaced || reducedMotion.matches) {
      rest();
      write(scroller.scrollHeight);
    } else if (spring === undefined) {
      spring = { position: scroller.scrollTop, velocity: 0 };
      steppedAt = performance.now();
      frame = requestAnimationFrame(step);
    }
  };

  const sync = () => {
    if (isHidden()) return;
    readMove();
    keepVisible();
    const isResized = scroller.clientHeight !== height;
    height = scroller.clientHeight;
    const distance = fromEnd();
    if (!options.isEnabled && isPlaced && spring === undefined)
      isFollowing = distance <= options.lockThreshold;
    else if (isFollowing && distance > END) {
      if (!isHeld) goToEnd(isResized ? "instant" : "spring");
    } else if (distance <= END) isFollowing = true;
    isPlaced ||=
      scroller.scrollHeight > scroller.clientHeight &&
      content.querySelector(`[${CHAT_MESSAGE_ID}]`) !== null;
    settle();
  };

  const onInput = () => {
    rest();
    isHeld = true;
    clearTimeout(release);
    release = setTimeout(() => {
      isHeld = false;
      sync();
    }, INPUT_MS);
  };

  const onScroll = () => {
    if (isHidden()) return;
    readMove();
    settle();
  };

  const sizes = new ResizeObserver(sync);
  const watchSizes = () => {
    sizes.disconnect();
    sizes.observe(scroller);
    // What is drawn beside the messages, such as a composer, moves the end.
    for (const element of content.parentElement?.children ?? [content])
      sizes.observe(element, { box: "border-box" });
  };
  const siblings = new MutationObserver(watchSizes);
  // Runs before the browser can scroll or draw what was just added.
  const nodes = new MutationObserver(sync);

  let bound = new AbortController();
  const bind = () => {
    const { signal } = bound;
    const own = scroller as HTMLElement;
    const anchoring = own.style.overflowAnchor;
    own.style.overflowAnchor = "none";
    signal.addEventListener("abort", () => {
      own.style.overflowAnchor = anchoring;
    });
    const isPage = scroller === document.scrollingElement;
    const target = isPage ? document : scroller;
    const passive = { signal, passive: true };
    target.addEventListener("scroll", onScroll, passive);
    target.addEventListener("wheel", onInput, passive);
    target.addEventListener("touchmove", onInput, passive);
    addEventListener("resize", sync, { signal });
    watchSizes();
  };

  bind();
  nodes.observe(content, { childList: true, subtree: true });
  if (content.parentElement !== null)
    siblings.observe(content.parentElement, { childList: true });
  sync();

  return {
    update: (next: ChatScrollerOptions) => {
      const isOpened = next.conversationId !== options.conversationId;
      options = next;
      const found = scrollerOf(content, options.scrollContainer);
      if (found !== scroller) {
        bound.abort();
        bound = new AbortController();
        rest();
        scroller = found;
        seen = scroller.scrollTop;
        visible = [];
        bind();
      }
      if (isOpened) {
        rest();
        visible = [];
        isFollowing = true;
        isPlaced = false;
      }
      sync();
    },
    toEnd: (behavior: ChatScrollBehavior) => {
      if (isHidden()) return;
      isFollowing = true;
      goToEnd(behavior);
      settle();
    },
    toMessage: (id: string) => {
      const message = messageOf(id);
      if (message === null || isHidden()) return;
      rest();
      const { scrollMarginTop } = getComputedStyle(message);
      write(
        scroller.scrollTop +
          topOf(message) -
          (Number(scrollMarginTop.replace("px", "")) || 0),
      );
      isPlaced = true;
      isFollowing = fromEnd() <= options.lockThreshold;
      settle();
    },
    stop: () => {
      rest();
      clearTimeout(release);
      bound.abort();
      sizes.disconnect();
      siblings.disconnect();
      nodes.disconnect();
    },
  };
};
