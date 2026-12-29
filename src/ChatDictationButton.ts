// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatDictationButton`, its look ported from Astryx 0.7.35
 * `Chat/ChatDictationButton.tsx`: a microphone that turns into bars that follow
 * the voice. The styles are copied, since Astryx keeps them private.
 *
 * It runs `ChatDictation` itself, so it takes that one's `props` and events
 * rather than a hook's result. It goes in a composer's `sendActions`. It is hidden
 * in a browser without speech recognition, unless `isHiddenWhenUnsupported` is
 * `false`.
 */

import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as Renderer from "effect/ui/Renderer";

import { Button } from "./Button.ts";
import { ChatDictation } from "./ChatDictation.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

export * from "./ChatDictation.ts";

const FORCED_COLORS = "@media (forced-colors: active)";

// Copied from Astryx 0.7.35 `Chat/ChatDictationButton.tsx`.
const styles = stylex.create({
  wrapper: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },
  // Drawn all the same, so `ControlChatDictation` finds the button.
  hidden: { display: "none" },
  bars: {
    position: "absolute",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
    zIndex: 1,
  },
  barsSm: { gap: "1.5px", height: "14px" },
  barsMd: { gap: "2px", height: "18px" },
  bar: {
    height: "100%",
    borderRadius: radiusVars["--radius-full"],
    // From the accent to the error color as the volume goes from 0.2 to 0.3.
    backgroundColor: {
      default: `color-mix(in srgb, ${colorVars["--color-accent"]}, ${colorVars["--color-error"]} clamp(0%, (var(--_dictation-volume, 0) - 0.2) * 1000%, 100%))`,
      "@media (prefers-reduced-motion: reduce)": colorVars["--color-accent"],
      [FORCED_COLORS]: "CanvasText",
    },
    transformOrigin: "center",
    transitionProperty: "transform, background-color",
    transitionDuration: {
      default: `calc(0.06s * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: "ease-out",
  },
  barSm: { width: "2px" },
  barMd: { width: "2.5px" },
  // A quiet voice, a level under 0.2, uses all of the height.
  level: (level: string) => ({
    transform: {
      default: `scaleY(calc(0.08 + 0.92 * min(1, sqrt(${level} / 0.2))))`,
      "@media (prefers-reduced-motion: reduce)": "scaleY(0.6)",
    },
  }),
});

type DictationOptions<M> = Parameters<typeof ChatDictation<M>>[1];

export interface ChatDictationParts {
  readonly isSupported: boolean;
  readonly isOn: boolean;
  readonly isListening: boolean;
  readonly button: <M>(
    element: ElementOf<M, "button">,
  ) => ElementOf<M, "button">;
  readonly meter: <M>(element: ElementOf<M, "span">) => ElementOf<M, "span">;
}

export interface ChatDictationButtonLookProps {
  /** `md` by default. */
  readonly size?: "sm" | "md" | undefined;
  /** `true` by default; `false` shows a disabled button instead. */
  readonly isHiddenWhenUnsupported?: boolean | undefined;
  /**
   * `Start dictation` or `Stop dictation` by default. One of your own should
   * change with the state.
   */
  readonly label?: string | undefined;
  /** StyleX styles merged after the wrapper's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface ChatDictationButtonOptions<
  M,
> extends ChatDictationButtonLookProps {
  readonly key?: string | undefined;
  readonly props?: DictationOptions<M>["props"] | undefined;
  readonly onEmit: DictationOptions<M>["onEmit"];
  /** For `ControlChatDictation`. */
  readonly buttonRef?: Renderer.Ref<HTMLButtonElement> | undefined;
}

export const ChatDictationButtonOmittedProps = {
  dictation: {
    rule: "react-runtime",
    reason: "A hook's result; the button runs `ChatDictation` itself.",
  },
} satisfies OmittedProps;

const BANDS = [0, 1, 2, 3, 4];

export const drawDictationButton = <M>(
  h: Html.H<M>,
  dictation: ChatDictationParts,
  options: ChatDictationButtonLookProps &
    Pick<ChatDictationButtonOptions<M>, "buttonRef">,
) => {
  const { size = "md", isHiddenWhenUnsupported = true, buttonRef } = options;
  const { isSupported, isOn, isListening } = dictation;
  const isSmall = size === "sm";
  const button = elementOf(h, "button");
  return withStyleX(
    withThemeProps(elementOf(h, "span"), "chat-dictation-button", {}),
    [
      styles.wrapper,
      options.xstyle,
      isHiddenWhenUnsupported && !isSupported && styles.hidden,
    ],
  ).children(
    isListening &&
      dictation
        .meter(
          withStyleX(elementOf(h, "span"), [
            styles.bars,
            isSmall ? styles.barsSm : styles.barsMd,
          ]),
        )
        .key("bars")
        .children(
          BANDS.map((band) =>
            withStyleX(elementOf(h, "span"), [
              styles.bar,
              isSmall ? styles.barSm : styles.barMd,
              styles.level(`var(--_dictation-band-${String(band)}, 0)`),
            ]),
          ),
        ),
    Button(h, {
      isIconOnly: true,
      label: options.label ?? (isOn ? "Stop dictation" : "Start dictation"),
      variant: "ghost",
      size,
      icon: isListening ? undefined : Icon(h, { icon: "microphone", size }),
      element: dictation.button(
        buttonRef === undefined ? button : button.ref(buttonRef),
      ),
    }).key("button"),
  );
};

/** A button that starts and stops dictation. */
export const ChatDictationButton = <M>(
  h: Html.H<M>,
  options: ChatDictationButtonOptions<M>,
) =>
  ChatDictation(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: options.props ?? {},
    onEmit: options.onEmit,
    view: (dictation) => drawDictationButton(h, dictation, options),
  });
