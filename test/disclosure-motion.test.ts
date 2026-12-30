import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("disclosure-motion");

it("animates the panel's measured height on open and keeps it inert through exit", async () => {
  const page = await newPage({ reducedMotion: "no-preference" });
  page.setDefaultTimeout(6000);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Shipping details" });
  await trigger.waitFor();
  await page.evaluate(() => {
    const record = (event: AnimationEvent) => {
      const panel = event.target;
      if (
        !(panel instanceof HTMLElement) ||
        !panel.matches(".astryx-collapsible-content")
      )
        return;
      if (event.type === "animationend" && Object.hasOwn(panel.dataset, "open"))
        document.body.dataset.openAnimation = event.animationName;
      if (
        event.type === "animationstart" &&
        Object.hasOwn(panel.dataset, "closed") &&
        panel.inert
      )
        document.body.dataset.closeAnimation = event.animationName;
    };
    document.addEventListener("animationstart", record);
    document.addEventListener("animationend", record);
  });
  await trigger.press("Enter");
  await page.locator("body[data-open-animation]").waitFor();
  const panel = page.locator(".astryx-collapsible-content");
  assert.isAbove(
    await panel.evaluate((element) => element.getBoundingClientRect().height),
    0,
  );
  await trigger.press("Enter");
  await page.locator("body[data-close-animation]").waitFor();
  await panel.waitFor({ state: "detached" });
  const [open, close] = await page
    .locator("body")
    .evaluate((body) => [
      body.dataset.openAnimation,
      body.dataset.closeAnimation,
    ]);
  assert.notEqual(open, close);
}, 60_000);

it("opens and closes without a motion duration when reduced motion is requested", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Shipping details" });
  await trigger.press("Enter");
  const panel = page.locator(".astryx-collapsible-content");
  assert.equal(
    await panel.evaluate(
      (element) => getComputedStyle(element).animationDuration,
    ),
    "0s",
  );
  await trigger.press("Enter");
  await panel.waitFor({ state: "detached" });
}, 60_000);
