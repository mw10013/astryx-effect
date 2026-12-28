// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `useChatStreamScroll` and `useChatNewMessages`, after Astryx 0.7.35
 * `Chat/useChatStreamScroll.ts` and `Chat/useChatNewMessages.ts`, as one
 * headless component. `ChatLayout` is its look; use it alone for a
 * conversation in a layout of your own.
 *
 * **Anatomy**
 *
 * | Part | Element |
 * | :-- | :-- |
 * | `viewport` | `<div>`: the element that scrolls. Leave it out and the conversation scrolls with `scrollContainer`, or the page |
 * | `content` | `<div>`: holds the messages, in `viewport` |
 * | `toEnd` | `<button>`: scrolls to the end |
 *
 * Each message's element carries its id, which `ChatMessage` and
 * `ChatSystemMessage` write from `messageId`.
 *
 * - A conversation opens at its end, at once.
 * - While the reader is at the end, it stays in view as messages arrive and
 *   grow, or as the box resizes. Any scroll up stops that, and a scroll back
 *   to the end starts it again.
 * - While the reader is elsewhere, the first visible message stays where it is,
 *   also when older ones are added above it.
 * - Under reduced motion every move is a jump.
 *
 * Differs from Astryx: a mount writes the position, so nothing has to be
 * called when the content grows. `isScrolledUp` is false while it follows, so a
 * long message that arrives at the end does not flash the button. The reader is
 * back at the end as soon as a scroll down reaches it, not when it ends.
 * `isLocked` is `isFollowing`. `lock` and `scrollToBottom` are
 * `ScrollChatToEnd`; `scrollToMessage` and `scrollToLastMessage` are
 * `ScrollChatToMessage`, after which only a message near the end is followed.
 *
 * Left out: `unlock`, for which `isEnabled` is the prop; `scrollIfLocked`.
 */

import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";

import { chatMessagesChange } from "./chatMessageIds.ts";
import {
  CHAT_VIEWPORT,
  type ChatPlace,
  type ChatScrollBehavior,
  makeChatScroller,
} from "./chatScroller.ts";
import { CHAT_SPRING } from "./chatSpring.ts";

/**
 * What scrolls the conversation when no `viewport` part is drawn: the page, or
 * the closest ancestor `selector` matches.
 */
export const ChatScrollContainer = Schema.Union([
  Schema.Literal("page"),
  Schema.Struct({ selector: Schema.String }),
]);
export type ChatScrollContainer = typeof ChatScrollContainer.Type;

export const ChatStreamScrollProps = Schema.Struct({
  /** Tells conversations apart: another one opens at its end. */
  conversationId: Schema.optional(Schema.String),
  /**
   * The messages' ids, in the order they are drawn. An id stays the same for a
   * message's whole life.
   */
  messageIds: Schema.Array(Schema.String),
  /** The page by default. */
  scrollContainer: Schema.optional(ChatScrollContainer),
  /** Whether the end is followed; true by default. */
  isEnabled: Schema.optional(Schema.Boolean),
  /**
   * How close to the end, in pixels, a scroll down has to come to follow it
   * again; 10 by default.
   */
  lockThreshold: Schema.optional(Schema.Number),
  /** How far from the end, in pixels, `isScrolledUp` starts; 100 by default. */
  buttonThreshold: Schema.optional(Schema.Number),
  /** How quickly the motion to the end settles; 0.7 by default. */
  damping: Schema.optional(Schema.Number),
  /** How fast that motion speeds up; 0.05 by default. */
  stiffness: Schema.optional(Schema.Number),
  /** A higher mass is slower; 1.25 by default. */
  mass: Schema.optional(Schema.Number),
});
export type ChatStreamScrollProps = typeof ChatStreamScrollProps.Type;

const TO_END = "astryx-chat-to-end";
const TO_MESSAGE = "astryx-chat-to-message";

type MessagesRef = Renderer.Ref<HTMLElement>;

const tell = (ref: MessagesRef, event: string, detail: string) =>
  Renderer.Refs.use((refs) => refs.lookup(ref)).pipe(
    Effect.map(
      Option.map((content) =>
        content.dispatchEvent(new CustomEvent(event, { detail })),
      ),
    ),
    Effect.as(Component.noop),
  );

/**
 * Scrolls to the end and follows it, as after the reader sends a message.
 * `ref` is the app's own, on the `content` part, or `ChatLayout`'s
 * `messagesRef`. `behavior` is `spring` by default.
 */
export const ScrollChatToEnd = Command.make(
  "Astryx.ScrollChatToEnd",
  {
    args: {
      ref: Renderer.Ref,
      behavior: Schema.optional(Schema.Literals(["spring", "instant"])),
    },
  },
  ({
    ref,
    behavior = "spring",
  }: {
    readonly ref: MessagesRef;
    readonly behavior?: ChatScrollBehavior | undefined;
  }) => tell(ref, TO_END, behavior),
);

/**
 * Puts the message with this id at the top of the view. It does nothing while
 * the message is not drawn. `ref` is as in `ScrollChatToEnd`.
 */
export const ScrollChatToMessage = Command.make(
  "Astryx.ScrollChatToMessage",
  { args: { ref: Renderer.Ref, messageId: Schema.String } },
  ({
    ref,
    messageId,
  }: {
    readonly ref: MessagesRef;
    readonly messageId: string;
  }) => tell(ref, TO_MESSAGE, messageId),
);

const HoldPlace = Mount.makeStream(
  "Astryx.HoldChatPlace",
  {
    args: {
      conversationId: Schema.UndefinedOr(Schema.String),
      scrollContainer: Schema.UndefinedOr(ChatScrollContainer),
      isEnabled: Schema.Boolean,
      lockThreshold: Schema.Number,
      buttonThreshold: Schema.Number,
      damping: Schema.Number,
      stiffness: Schema.Number,
      mass: Schema.Number,
    },
  },
  (content: HTMLElement, args, changes) =>
    Stream.callback<ChatPlace>(
      Effect.fnUntraced(function* (queue) {
        const scroller = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const made = makeChatScroller(content, args, (place) => {
              Queue.offerUnsafe(queue, place);
            });
            const listeners = new AbortController();
            const listen = (event: string, run: (detail: string) => void) => {
              content.addEventListener(
                event,
                ({ detail }: CustomEventInit<string>) => {
                  run(detail ?? "");
                },
                { signal: listeners.signal },
              );
            };
            listen(TO_END, (behavior) => {
              made.toEnd(behavior as ChatScrollBehavior);
            });
            listen(TO_MESSAGE, made.toMessage);
            return {
              ...made,
              stop: () => {
                listeners.abort();
                made.stop();
              },
            };
          }),
          ({ stop }) => Effect.sync(stop),
        );
        yield* changes.pipe(
          Stream.runForEach((next) =>
            Effect.sync(() => {
              scroller.update(next);
            }),
          ),
          Effect.forkScoped,
        );
      }),
    ),
);

const ChatStreamScrollMessage = UiSchema.TaggedEnum({
  Moved: { isFollowing: Schema.Boolean, isScrolledUp: Schema.Boolean },
  AddedMessage: {},
  OpenedConversation: {},
  PressedToEnd: {},
});

const Content = Html.ref("AstryxChatStreamScroll.content", "div");

export const ChatStreamScroll = Html.component({
  name: "AstryxChatStreamScroll",
  props: ChatStreamScrollProps,
  model: Schema.Struct({
    /** Whether the end stays in view as the conversation grows. */
    isFollowing: Schema.Boolean,
    /** Whether the reader is farther from the end than `buttonThreshold`. */
    isScrolledUp: Schema.Boolean,
    /** Whether a message arrived since the reader left the end. */
    hasNewMessages: Schema.Boolean,
  }),
  message: ChatStreamScrollMessage,
  restore: false,
}).make({
  init: () => ({
    isFollowing: true,
    isScrolledUp: false,
    hasNewMessages: false,
  }),
  onPropsChange: (props, previous) => {
    const change = chatMessagesChange(previous, props);
    if (change === undefined) return undefined;
    return change === "opened"
      ? ChatStreamScrollMessage.OpenedConversation()
      : ChatStreamScrollMessage.AddedMessage();
  },
  update: {
    Moved: ($, { isFollowing, isScrolledUp }) =>
      $.evolve({
        isFollowing,
        isScrolledUp,
        hasNewMessages: $.model.hasNewMessages && !isFollowing,
      }),
    AddedMessage: ($) => $.evolve({ hasNewMessages: !$.model.isFollowing }),
    OpenedConversation: ($) => $.evolve({ hasNewMessages: false }),
    PressedToEnd: ($) => $.run(ScrollChatToEnd.make({ ref: Content })),
  },
  parts: (p, model) => ({
    ...model,
    viewport: p.part("div", (b) => b.attr(CHAT_VIEWPORT, "")),
    content: p.part("div", (b) =>
      b.ref(Content).onMount(
        HoldPlace({
          conversationId: p.props.conversationId,
          scrollContainer: p.props.scrollContainer,
          isEnabled: p.props.isEnabled ?? true,
          lockThreshold: p.props.lockThreshold ?? 10,
          buttonThreshold: p.props.buttonThreshold ?? 100,
          damping: p.props.damping ?? CHAT_SPRING.damping,
          stiffness: p.props.stiffness ?? CHAT_SPRING.stiffness,
          mass: p.props.mass ?? CHAT_SPRING.mass,
        }).pipe(Mount.map((place) => ChatStreamScrollMessage.Moved(place))),
      ),
    ),
    toEnd: p.part("button", (b) =>
      b.on("click", ChatStreamScrollMessage.PressedToEnd()),
    ),
  }),
});
