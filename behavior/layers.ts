import { eachActedStep, isOn, type Move, provesUse, useOf } from "./moves.ts";
import {
  type Cause,
  describeStep,
  isKey,
  type Snapshot,
  type Step,
  type Subject,
} from "./trace.ts";

const usesField = (step: Step, page: Snapshot) => {
  const use = useOf(step, page);
  return use?.on === "field" && ["press", "Enter", "Space"].includes(use.by)
    ? use
    : undefined;
};

const isMouseOver = ({ parts }: Subject, done: readonly Step[]) => {
  const last = done.findLast(
    (step) => "part" in step || step.do === "leave" || step.do === "drag",
  );
  return (
    last !== undefined &&
    last.do !== "tab-to" &&
    (isOn(last, "field") ||
      isOn(last, "layer") ||
      Object.entries(parts.own ?? {}).some(
        ([name, { isInPopup }]) =>
          isInPopup === true && isOn(last, `own:${name}`),
      ))
  );
};

const isPinnedBefore = ({ done, seen }: Pick<Cause, "done" | "seen">) =>
  done.reduce((isPinned, step, index) => {
    const page = seen[index];
    if (page !== undefined && usesField(step, page) !== undefined) {
      return !isPinned;
    }
    return isPinned && (step.do === "hover" || step.do === "leave");
  }, false);

const judgePinning = (move: Move, isOpen: boolean) => {
  const { step, before } = move;
  const did = describeStep(step);
  const isPinned = isPinnedBefore(move);
  const use = usesField(step, before);
  if (use !== undefined) {
    return {
      proves: provesUse(use),
      fault:
        isOpen === !isPinned
          ? undefined
          : `${did} ${isPinned ? "left it open" : "closed it"}`,
    };
  }
  if (!isPinned || (step.do !== "leave" && step.do !== "hover")) {
    return undefined;
  }
  return {
    proves: ["a pinned layer stays"],
    fault: isOpen ? undefined : `${did} closed what a press had pinned`,
  };
};

/**
 * What hovering the field opens shows once the mouse has rested on the field,
 * stays while the mouse moves onto it, and goes once neither mouse nor focus is
 * there. Key focus opens a tooltip or card too. One pinned by using the field stays
 * until the next use.
 */
export const hoverOpens = eachActedStep((move, { subject }) => {
  const { step, done, before, after, state } = move;
  const { hover } = subject;
  if (hover === undefined || state === "disabled") return undefined;
  const layer = hover === "popup" ? "popup" : "tooltip";
  const wasOpen = before.layers.includes(layer);
  const isOpen = after.layers.includes(layer);
  const did = describeStep(step);
  const pinning =
    hover !== "popup" && hover.pins === true
      ? judgePinning(move, isOpen)
      : undefined;
  if (pinning !== undefined) return pinning;
  const opens = (how: string) => ({
    proves: [`${how} opens the layer`],
    fault: isOpen ? undefined : `${did} opened nothing`,
  });
  if (step.do === "hover") {
    if (step.part !== "field") {
      return wasOpen && isMouseOver(subject, [step])
        ? {
            proves: ["the layer takes the mouse"],
            fault: isOpen ? undefined : `${did} closed it`,
          }
        : undefined;
    }
    return isMouseOver(subject, done) ? undefined : opens("hover");
  }
  if (layer === "tooltip" && step.do === "tab-to" && step.part === "field") {
    return opens("focus");
  }
  // The mouse gives a menu's row focus on its way out, which no user asked for.
  const isFocusChosen =
    layer === "tooltip" ||
    done.some(
      (one) => one.do === "key" || (isOn(one, "field") && one.do === "press"),
    );
  const isThere =
    (isFocusChosen && (after.focus.on === "field" || after.focus.inPopup)) ||
    isMouseOver(subject, [...done, step]);
  const hasLeft = step.do === "leave" || isKey(step, "Tab", "Shift+Tab");
  if (!hasLeft || !wasOpen || isThere) return undefined;
  return {
    proves: ["leaving closes the layer"],
    fault: isOpen ? `${did} left it open` : undefined,
  };
});

const secondsIn = (steps: readonly Step[]) =>
  steps.reduce((sum, step) => sum + (step.do === "wait" ? step.seconds : 0), 0);

/** A notice stays for its time and while the mouse or focus is on it, and then leaves by itself. */
export const noticeLeaves = eachActedStep((move, { subject }) => {
  const { step, done, seen, before, after, state } = move;
  const { notice } = subject;
  if (notice === undefined || state === "disabled") return undefined;
  const use = usesField(step, before);
  if (use !== undefined) {
    return {
      proves: provesUse(use),
      fault: after.hasNotice
        ? undefined
        : `${describeStep(step)} on the field showed no notice`,
    };
  }
  if (step.do !== "wait" || !before.hasNotice) return undefined;
  const lastTouch = done.findLastIndex((one) => one.do !== "wait");
  const waited = secondsIn([...done.slice(lastTouch), step]);
  const last = done.findLast((one) => "part" in one || one.do === "leave");
  const isHeld =
    (last !== undefined && isOn(last, "layer")) ||
    before.focus.on.startsWith("own:");
  if (isHeld) {
    return {
      proves: ["a notice in use stays"],
      fault: after.hasNotice ? undefined : "the notice left while in use",
    };
  }
  if (waited > notice.seconds) {
    return {
      proves: ["a notice leaves"],
      fault: after.hasNotice ? "the notice never left" : undefined,
    };
  }
  const touch = done[lastTouch];
  const page = seen[lastTouch];
  const isUntouched =
    touch !== undefined &&
    page !== undefined &&
    usesField(touch, page) !== undefined;
  return isUntouched
    ? {
        proves: ["a notice stays for its time"],
        fault: after.hasNotice
          ? undefined
          : `the notice left within ${String(waited)} s, and stays ${String(notice.seconds)}`,
      }
    : undefined;
});
