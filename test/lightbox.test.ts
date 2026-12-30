import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("lightbox");

it("expands a clipped caption in place and resets it on paging and reopening", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const more = button("more");
  const less = button("less");
  const caption = page.locator("[data-lightbox-caption]");
  await button("A red dune").click();
  await more.waitFor();
  assert.equal(
    await more.getAttribute("aria-controls"),
    await caption.getAttribute("id"),
  );
  const photo = page.getByRole("img", { name: "A red dune" });
  const before = await photo.boundingBox();
  const height = () => caption.evaluate((node) => node.clientHeight);
  const clamped = await height();
  await more.press("Enter");
  await less.waitFor();
  assert.equal(await less.getAttribute("aria-expanded"), "true");
  assert.isAbove(await height(), clamped);
  assert.deepEqual(await photo.boundingBox(), before);
  await page.keyboard.press("Space");
  await more.waitFor();
  assert.isTrue(await more.evaluate((node) => node === document.activeElement));
  await more.click();
  await button("Previous").click();
  await caption.waitFor({ state: "detached" });
  await button("Previous").click();
  await caption.getByText("Dusk over the ridge").waitFor();
  assert.equal(await caption.getByRole("button").count(), 0);
  await button("Next").click();
  await button("Next").click();
  await more.click();
  await button("Close").click();
  await button("A red dune").click();
  await more.waitFor();
  assert.equal(await more.getAttribute("aria-expanded"), "false");
}, 60_000);
