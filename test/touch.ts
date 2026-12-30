import type { Page } from "playwright";

type At = readonly [x: number, y: number];

/** Real touch input, through the DevTools protocol, for a `hasTouch` page. */
export const touchOf = async (page: Page) => {
  const cdp = await page.context().newCDPSession(page);
  const send = (
    type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
    ...points: readonly At[]
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  const down = (...at: readonly At[]) => send("touchStart", ...at);
  const move = async (from: At, to: At, { steps = 10, wait = 16 } = {}) => {
    for (let step = 1; step <= steps; step += 1) {
      await send("touchMove", [
        from[0] + ((to[0] - from[0]) * step) / steps,
        from[1] + ((to[1] - from[1]) * step) / steps,
      ]);
      await page.waitForTimeout(wait);
    }
  };
  const up = () => send("touchEnd");
  const cancel = () => send("touchCancel");
  /** A finger that stops before it lifts, so it leaves no speed. */
  const drag = async (from: At, to: At) => {
    await down(from);
    await move(from, to);
    await page.waitForTimeout(80);
    await up();
  };
  const flick = async (from: At, to: At, steps: number) => {
    const start = await page.evaluate(
      () => performance.timeOrigin + performance.now(),
    );
    for (let step = 0; step <= steps + 1; step += 1) {
      const end = step > steps;
      await cdp.send("Input.dispatchTouchEvent", {
        type: end ? "touchEnd" : step === 0 ? "touchStart" : "touchMove",
        timestamp: (start + (step - steps - 1) * 16) / 1000,
        touchPoints: end
          ? []
          : [
              {
                x: from[0] + ((to[0] - from[0]) * step) / steps,
                y: from[1] + ((to[1] - from[1]) * step) / steps,
              },
            ],
      });
    }
  };
  const tap = async (at: At) => {
    await down(at);
    await up();
  };
  return { down, move, up, cancel, drag, flick, tap };
};
