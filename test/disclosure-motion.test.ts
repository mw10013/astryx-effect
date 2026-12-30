import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("disclosure-motion");

it.each([
  { url: "/", label: "Shipping details" },
  { url: "/?group", label: "Alerts" },
])(
  "animates the $label panel and keeps it inert through exit",
  async ({ url, label }) => {
    const page = await newPage({ reducedMotion: "no-preference" });
    page.setDefaultTimeout(6000);
    await page.goto(url);
    const trigger = page.getByRole("button", { name: label });
    const root = page.locator(".astryx-collapsible").filter({ has: trigger });
    const content = root.locator(".astryx-collapsible-content");
    await trigger.waitFor();
    await root.evaluate((root) => {
      const record = (event: Event) => {
        const panel = event.target;
        if (
          !(event instanceof TransitionEvent) ||
          !(panel instanceof HTMLElement) ||
          event.propertyName !== "height" ||
          !panel.firstElementChild?.matches(".astryx-collapsible-content")
        )
          return;
        if (
          event.type === "transitionend" &&
          Object.hasOwn(panel.dataset, "open")
        )
          document.body.dataset.openMotion = "";
        if (
          event.type === "transitionstart" &&
          Object.hasOwn(panel.dataset, "closed") &&
          panel.inert
        )
          document.body.dataset.closeMotion = "";
      };
      root.addEventListener("transitionstart", record);
      root.addEventListener("transitionend", record);
    });
    await trigger.press("Enter");
    await page.locator("body[data-open-motion]").waitFor();
    assert.isAbove(
      await content.evaluate(
        (element) => element.getBoundingClientRect().height,
      ),
      0,
    );
    await trigger.press("Enter");
    await page.locator("body[data-close-motion]").waitFor();
    await content.waitFor({ state: "detached" });
  },
  60_000,
);

it("reverses an opening panel without first jumping to full height", async () => {
  const page = await newPage({ reducedMotion: "no-preference" });
  page.setDefaultTimeout(6000);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Shipping details" });
  const root = page.locator(".astryx-collapsible");
  await root.evaluate((root) => {
    let reversed = false;
    root.addEventListener("transitionstart", (event) => {
      const panel = event.target;
      if (
        !(event instanceof TransitionEvent) ||
        !(panel instanceof HTMLElement) ||
        event.propertyName !== "height" ||
        !panel.firstElementChild?.matches(".astryx-collapsible-content")
      )
        return;
      if (!reversed && Object.hasOwn(panel.dataset, "open")) {
        reversed = true;
        root.querySelector("button")?.click();
      } else if (Object.hasOwn(panel.dataset, "closed")) {
        document.body.dataset.reversalHeight = String(
          panel.getBoundingClientRect().height,
        );
        document.body.dataset.fullHeight = String(panel.scrollHeight);
      }
    });
  });
  await trigger.press("Enter");
  const measured = page.locator("body[data-reversal-height]");
  await measured.waitFor();
  const [reversalHeight, fullHeight] = await measured.evaluate((body) => [
    Number(body.dataset.reversalHeight),
    Number(body.dataset.fullHeight),
  ]);
  assert.isAbove(reversalHeight, 0);
  assert.isBelow(reversalHeight, fullHeight);
  await root
    .locator(".astryx-collapsible-content")
    .waitFor({ state: "detached" });
}, 60_000);

it("opens and closes without a motion duration when reduced motion is requested", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Shipping details" });
  await trigger.press("Enter");
  const content = page.locator(".astryx-collapsible-content");
  const duration = await content
    .locator("..")
    .evaluate((panel) => getComputedStyle(panel).transitionDuration);
  assert.equal(duration, "0s");
  await trigger.press("Enter");
  await content.waitFor({ state: "detached" });
}, 60_000);
