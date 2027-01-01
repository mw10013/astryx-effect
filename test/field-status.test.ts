import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("field-status");

const FIELDS = {
  "text-input": 0,
  "text-area": 0,
  "number-input": 2,
  selector: 0,
  "multi-selector": 1,
  typeahead: 1,
  tokenizer: 2,
};

it("rings a status field while its editor has focus, not its other buttons", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const [name, buttons] of Object.entries(FIELDS)) {
    const box = page.locator(`.astryx-${name}`);
    await box.waitFor();
    const rings = await box.evaluate((element) => {
      const isRinged = (control: HTMLElement) => {
        control.focus();
        return (
          document.activeElement === control &&
          getComputedStyle(element).boxShadow !== "none"
        );
      };
      const controls = [
        element as HTMLElement,
        ...element.querySelectorAll<HTMLElement>("input, textarea, button"),
      ].filter(
        (control) =>
          control.matches("input, textarea, button") &&
          control.closest("[popover]") === null &&
          control.getAttribute("aria-hidden") !== "true",
      );
      const isEditor = (control: HTMLElement) =>
        Object.hasOwn(control.dataset, "astryxFieldEditor");
      return {
        editor: controls.filter(isEditor).map(isRinged),
        other: controls.filter((control) => !isEditor(control)).map(isRinged),
      };
    });
    assert.deepStrictEqual(
      rings,
      { editor: [true], other: Array.from({ length: buttons }, () => false) },
      name,
    );
  }
}, 60_000);

it("labels a custom control and exposes help and pending states", async () => {
  const page = await newPage();
  await page.goto("/?help");
  await page.getByText("Owner", { exact: true }).click();
  await page.locator("#owner:focus").waitFor();
  const tip = page.getByRole("button", { name: "About Owner" });
  await tip.click();
  await page
    .getByText("This person manages billing.", { exact: true })
    .first()
    .waitFor();
  await page.keyboard.press("Escape");
  await page.getByText("Region", { exact: true }).hover();
  await page
    .locator(".astryx-tooltip")
    .filter({ hasText: "Set by your organization" })
    .waitFor();
  const code = page.getByRole("textbox", { name: "Team Code" });
  await code.hover();
  await page
    .locator(".astryx-tooltip")
    .filter({ hasText: "Managed centrally" })
    .waitFor();

  assert.include(
    await code.evaluate(
      (node) =>
        node
          .getAttribute("aria-describedby")
          ?.split(" ")
          .map(
            (id) => document.querySelector(`#${CSS.escape(id)}`)?.textContent,
          )
          .join(" ") ?? "",
    ),
    "Managed centrally",
  );
  const box = page.getByRole("checkbox", { name: "Lock" });
  await box.press("Space");
  assert.equal(await box.getAttribute("aria-checked"), "false");
  assert.equal(await box.getAttribute("aria-busy"), "true");
  assert.equal(
    await page
      .getByRole("textbox", { name: "Comment" })
      .getAttribute("aria-busy"),
    "true",
  );
}, 60_000);

it("keeps punctuation after a Latin time while Arabic messages follow the page", async () => {
  const page = await newPage();
  await page.goto("/");
  const order = (role: "alert" | "status") =>
    page
      .locator('[dir="rtl"]')
      .getByRole(role)
      .evaluate((node) => {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        let text = walker.nextNode();
        while (text && !text.textContent?.includes("12:30!"))
          text = walker.nextNode();
        if (!text) throw new Error("Missing time");
        const x = (index: number) => {
          const range = new Range();
          range.setStart(text, index);
          range.setEnd(text, index + 1);
          return range.getBoundingClientRect().x;
        };
        const start = text.textContent?.indexOf("12:30!") ?? 0;
        return x(start + 5) > x(start);
      });
  assert.isTrue(await order("alert"));
  assert.isFalse(await order("status"));
}, 60_000);
