import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Mount from "effect/ui/Mount";

const ONSET = Duration.millis(150);
const FLASH = Duration.millis(100);
const SLOP = 10;
const DISABLED = ':disabled,[aria-disabled="true"]';

const insideScrollView = (target: HTMLElement) => {
  const root = target.ownerDocument.scrollingElement;
  let horizontal = true;
  let vertical = true;
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    const { touchAction } = style;
    const both = touchAction === "auto" || touchAction === "manipulation";
    horizontal &&= both || touchAction.includes("pan-x");
    vertical &&= both || touchAction.includes("pan-y");
    const scrolls = (overflow: string) =>
      overflow === "auto" ||
      overflow === "scroll" ||
      (node === root && overflow === "visible");
    if (
      (vertical &&
        scrolls(style.overflowY) &&
        node.scrollHeight > node.clientHeight + 1) ||
      (horizontal &&
        scrolls(style.overflowX) &&
        node.scrollWidth > node.clientWidth + 1)
    )
      return true;
    if (style.position === "fixed") return false;
  }
  return false;
};

interface Surface {
  readonly target: HTMLElement;
  readonly release?: () => void;
}

export const makePressFeedback = (
  name: string,
  surface: (
    content: HTMLElement,
    control: HTMLElement,
    event: PointerEvent,
  ) => Surface,
) =>
  Mount.make(name, {}, (content: HTMLElement) =>
    Effect.callback<never>(() => {
      const control = content.parentElement;
      if (!control) return;
      const listeners = new AbortController();
      const { signal } = listeners;
      const doc = control.ownerDocument;
      let contact: PointerEvent | undefined;
      let current: Surface | undefined;
      let timer: number | undefined;

      const release = () => {
        contact = undefined;
        doc.removeEventListener("scroll", scroll, true);
        current?.release?.();
      };
      const clear = () => {
        window.clearTimeout(timer);
        if (contact) release();
        if (current) delete current.target.dataset.astryxPress;
        current = undefined;
      };
      const scroll = (event: Event) => {
        if (event.target instanceof Node && event.target.contains(control))
          clear();
      };
      const paint = () => {
        if (current && !current.target.matches(DISABLED))
          current.target.dataset.astryxPress = "on";
      };
      control.addEventListener(
        "pointerdown",
        (event) => {
          if (
            event.pointerType !== "touch" ||
            !event.isPrimary ||
            control.matches(DISABLED) ||
            !matchMedia("(pointer: coarse)").matches
          )
            return;
          clear();
          contact = event;
          current = surface(content, control, event);
          doc.addEventListener("scroll", scroll, true);
          if (insideScrollView(current.target))
            timer = window.setTimeout(paint, Duration.toMillis(ONSET));
          else paint();
        },
        { signal },
      );
      control.addEventListener(
        "pointermove",
        (event) => {
          if (
            contact?.pointerId === event.pointerId &&
            Math.hypot(
              event.clientX - contact.clientX,
              event.clientY - contact.clientY,
            ) > SLOP
          )
            clear();
        },
        { signal },
      );
      control.addEventListener(
        "pointerup",
        (event) => {
          if (contact?.pointerId !== event.pointerId) return;
          release();
          if (current?.target.dataset.astryxPress === "on") {
            clear();
            return;
          }
          window.clearTimeout(timer);
          paint();
          timer = window.setTimeout(clear, Duration.toMillis(FLASH));
        },
        { signal },
      );
      const cancel = (event: PointerEvent) => {
        if (contact?.pointerId === event.pointerId) clear();
      };
      control.addEventListener("pointercancel", cancel, { signal });
      control.addEventListener("lostpointercapture", cancel, { signal });
      return Effect.sync(() => {
        listeners.abort();
        clear();
      });
    }),
  );
