// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatMessageList`, ported from Astryx 0.7.35
 * `Chat/ChatMessageList.tsx`: the `role="log"` around a conversation's
 * messages. The styles are copied, since Astryx keeps them private. The
 * density reaches the messages as custom properties, as `chatMessageLook.ts`
 * says. It scrolls nothing itself: put it in a `ChatLayout`, or in
 * `ChatStreamScroll`'s `content`, which keeps its place when messages are added
 * above. In a plain box the top stays in view and asks until all the history is
 * loaded.
 *
 * Astryx names the log nowhere; `label` names it here.
 *
 * `older` takes the place of Astryx's `scrollToTopAction`, whose promise is
 * the app's own state here. The top asks for older messages each time it comes
 * into view, and again after `oldestId` changes. A load that failed is asked
 * for again only once the user scrolls away and back. Messages added above are
 * not announced: the log is `aria-live="off"` for 500 ms after `oldestId`
 * changes, so a message that arrives at the end in that time is silent too.
 */

import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import { focusVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import type * as Types from "effect/Types";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { type ChatDensity, chatDensityStyles } from "./chatMessageLook.ts";
import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Spinner } from "./Spinner.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export type { ChatDensity } from "./chatMessageLook.ts";

// Copied from Astryx 0.7.35 `Chat/ChatMessageList.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
  },
  focusRingInset: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  inner: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
  },
  compact: {
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
  },
  balanced: {
    gap: spacingVars["--spacing-4"],
    paddingBlock: spacingVars["--spacing-4"],
    paddingInline: spacingVars["--spacing-4"],
  },
  spacious: {
    gap: spacingVars["--spacing-6"],
    paddingBlock: spacingVars["--spacing-6"],
    paddingInline: spacingVars["--spacing-6"],
  },
  spacer: {
    flex: 1,
    minHeight: 0,
  },
  loadingTop: {
    position: "sticky",
    insetBlockStart: 0,
    display: "flex",
    justifyContent: "center",
    paddingBlock: spacingVars["--spacing-3"],
  },
  emptyState: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    minHeight: 0,
  },
});

// Copied from Astryx 0.7.35 `Chat/ChatMessageList.tsx`.
const gapStyles = stylex.create({
  0: { gap: spacingVars["--spacing-0"] },
  0.5: { gap: spacingVars["--spacing-0-5"] },
  1: { gap: spacingVars["--spacing-1"] },
  1.5: { gap: spacingVars["--spacing-1-5"] },
  2: { gap: spacingVars["--spacing-2"] },
  3: { gap: spacingVars["--spacing-3"] },
  4: { gap: spacingVars["--spacing-4"] },
  5: { gap: spacingVars["--spacing-5"] },
  6: { gap: spacingVars["--spacing-6"] },
  8: { gap: spacingVars["--spacing-8"] },
  10: { gap: spacingVars["--spacing-10"] },
});

const HISTORY_SILENCE = Duration.millis(500);

const ChatLogMessage = UiSchema.TaggedEnum({
  ChangedOldest: {},
  ReportedOldest: { oldestId: Schema.String },
  CrossedTop: { isVisible: Schema.Boolean },
});

const WaitForReport = Command.make(
  "ChatMessageList.WaitForReport",
  { args: { oldestId: Schema.String }, mode: "switch" },
  ({ oldestId }) =>
    Effect.as(
      Effect.sleep(HISTORY_SILENCE),
      ChatLogMessage.ReportedOldest({ oldestId }),
    ),
);

const ChatLog = Html.component({
  name: "AstryxChatLog",
  props: Schema.Struct({
    oldestId: Schema.String,
    isLoading: Schema.Boolean,
  }),
  model: Schema.Struct({ reportedId: Schema.String }),
  message: ChatLogMessage,
  events: UiSchema.TaggedEnum({ ReachedTop: {} }),
  restore: false,
}).make({
  init: ({ props }) => ({ reportedId: props.oldestId }),
  onPropsChange: ({ oldestId }, previous) =>
    oldestId === previous.oldestId ? undefined : ChatLogMessage.ChangedOldest(),
  update: {
    ChangedOldest: ($) =>
      $.run(WaitForReport.make({ oldestId: $.props.oldestId })),
    ReportedOldest: ($, { oldestId }) => $.evolve({ reportedId: oldestId }),
    CrossedTop: ($, { isVisible }) =>
      isVisible && !$.props.isLoading
        ? $.emit({ _tag: "ReachedTop" })
        : $.model,
  },
  parts: (p, { reportedId }) => ({
    log: p.part("div", (b) =>
      b.attrs({
        role: "log",
        "aria-live": reportedId === p.props.oldestId ? "polite" : "off",
      }),
    ),
    top: p.part("div", (b) =>
      b
        .attr("aria-hidden", "true")
        .onMount(
          HtmlMount.OnScreen({}).pipe(
            Mount.map((isVisible) => ChatLogMessage.CrossedTop({ isVisible })),
          ),
        ),
    ),
  }),
});

/** Older messages that load as the user reaches the top. */
export interface ChatOlderMessages<M> {
  /** Whether there are older messages to load. */
  readonly hasOlder: boolean;
  /**
   * Whether a load runs now, which shows a spinner at the top. Turn it off in
   * the update that adds the messages.
   */
  readonly isLoading: boolean;
  /**
   * The first message's id, empty without one. When it changes, the messages
   * above are history, which is not announced. Keep it when a list with a limit
   * drops its first message, or the new one is not announced either.
   */
  readonly oldestId: string;
  /**
   * The message that loads more, sent when the top comes into view. After a
   * failed load, a list shorter than its box needs a retry button of the app's.
   */
  readonly onReachTop: M;
}

export interface ChatMessageListProps<M, R = never> {
  /** Two lists under one parent each need one. */
  readonly key?: string | undefined;
  /** The log's accessible name; "Conversation" by default. */
  readonly label?: string | undefined;
  /** `balanced` by default; a message can have its own. */
  readonly density?: ChatDensity | undefined;
  /** The space between rows, in place of the density's. */
  readonly gap?: SpacingStep | undefined;
  /** Where a list shorter than its box sits; `bottom` by default. */
  readonly align?: "top" | "bottom" | undefined;
  /** Drawn while there are no messages. */
  readonly emptyState?: View.Input<M, R> | undefined;
  /**
   * Whether a message is still arriving. The log is then `aria-busy`, so a
   * screen reader can wait for the whole message.
   */
  readonly isStreaming?: boolean | undefined;
  readonly older?: ChatOlderMessages<M> | undefined;
  /** StyleX styles merged after the list's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatMessageListOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the messages.",
  },
  scrollToTopAction: {
    rule: "react-runtime",
    reason: "A promise a transition tracks; `older` takes the app's state.",
  },
} satisfies OmittedProps;

/**
 * A conversation's log, with `children` as its rows: `ChatMessage`s and
 * `ChatSystemMessage`s, each with a `key`, so one added above moves the others
 * and does not redraw them.
 */
export const ChatMessageList = <M, R = never>(
  h: Html.H<M>,
  props: ChatMessageListProps<M, R>,
  children: View.Input<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const { older, gap } = props;
  const density = props.density ?? "balanced";
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  return ChatLog(h, {
    key: props.key,
    props: {
      oldestId: older?.oldestId ?? "",
      isLoading: older?.isLoading === true,
    },
    onEmit: { ReachedTop: () => older?.onReachTop },
    view: ({ log, top }) =>
      log(
        withStyleX(
          withThemeProps(elementOf(h, "div"), "chat-message-list", { density }),
          [
            chatDensityStyles[density],
            focusOutlineStyles.focusVisible,
            styles.root,
            styles.focusRingInset,
            props.xstyle,
          ],
        ),
      )
        .attrs({
          "aria-label": props.label ?? "Conversation",
          "aria-busy": props.isStreaming === true ? "true" : undefined,
          tabindex: "0",
        })
        .children(
          div([
            styles.inner,
            styles[density],
            gap !== undefined && gapStyles[gap],
          ]).children(
            older?.isLoading === true &&
              div(styles.loadingTop)
                .key("loading")
                .children(
                  Spinner(h, { size: "md" }).attr("aria-hidden", "true"),
                  VisuallyHidden(h).children("Loading older messages"),
                ),
            older?.hasOlder === true &&
              top(elementOf(h, "div")).key(`top:${older.oldestId}`),
            props.align !== "top" &&
              div(styles.spacer).key("spacer").attr("aria-hidden", "true"),
            isRenderable(children)
              ? children
              : isRenderable(props.emptyState) &&
                  div(styles.emptyState)
                    .key("empty")
                    .children(props.emptyState),
          ),
        ),
  });
};
