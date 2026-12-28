import { assert, describe, it } from "@effect/vitest";
import type { Locator } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("otp-field");

const LOOK = [
  "backgroundColor",
  "borderColor",
  "borderRadius",
  "borderWidth",
  "boxShadow",
  "height",
  "opacity",
] as const;

const look = (box: Locator) =>
  box.evaluate((element, names) => {
    const style = getComputedStyle(element);
    return names.map((name) => style[name]);
  }, LOOK);

const descriptionOf = (slot: Locator) =>
  slot.evaluate((element) =>
    (element.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.querySelector(`#${id}`)?.textContent)
      .join(", "),
  );

describe("OTPField", () => {
  it.each([
    "size=sm",
    "size=md",
    "size=lg",
    "status=warning",
    "status=success",
    "invalid",
    "disabled",
  ])(
    "draws each slot as TextInput's box, at rest, hovered and focused: %s",
    async (search) => {
      const page = await newPage({ reducedMotion: "reduce" });
      await page.goto(`/?${search}`);
      page.setDefaultTimeout(5000);
      const slot = page.locator(".astryx-otp-field input").nth(1);
      const box = page.locator(".astryx-text-input");
      await slot.waitFor();
      assert.deepStrictEqual(await look(slot), await look(box));
      const { width, height } = (await slot.boundingBox()) ?? {};
      assert.strictEqual(width, height);

      await box.hover();
      const hovered = await look(box);
      await slot.hover();
      assert.deepStrictEqual(await look(slot), hovered);
      if (search === "disabled") return;

      await box.locator("input").focus();
      const focused = await look(box);
      await slot.focus();
      assert.deepStrictEqual(await look(slot), focused);
    },
    60_000,
  );

  it("shrinks its slots to fit a narrow box", async () => {
    const page = await newPage({ viewport: { width: 120, height: 600 } });
    await page.goto("/");
    const slots = page.locator(".astryx-otp-field");
    assert.isAtMost(
      await slots.evaluate((row) => row.scrollWidth - row.clientWidth),
      0,
    );
  }, 60_000);

  it("takes a typed code, and names, describes and marks its slots", async () => {
    const page = await newPage();
    await page.goto("/?invalid");
    const group = page.getByRole("group", { name: "Code" });
    const third = group.getByRole("textbox", { name: "Code 3 of 4" });
    await third.click();
    await page.keyboard.type("34");
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent === "1234",
    );
    assert.strictEqual(await third.inputValue(), "3");
    assert.strictEqual(await third.getAttribute("aria-invalid"), "true");
    assert.strictEqual(await descriptionOf(third), "Four digits, Wrong code");
  }, 60_000);

  it("describes its slots by a warning's message", async () => {
    const page = await newPage();
    await page.goto("/?status=warning");
    const first = page.getByRole("textbox", { name: "Code 1 of 4" });
    assert.deepStrictEqual(
      (await descriptionOf(first)).split(", ").toSorted(),
      ["Four digits", "Look again"],
    );
  }, 60_000);
});
