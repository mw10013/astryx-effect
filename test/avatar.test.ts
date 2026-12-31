import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("avatar");

it("composes presence into the image name and updates the name when status changes", async () => {
  const page = await newPage();
  await page.goto("/");
  const grace = page.getByRole("img", { name: "Grace Hopper, Online" });
  await grace.hover();
  await page
    .locator(".astryx-tooltip")
    .filter({ hasText: "Grace Hopper" })
    .waitFor();
  await page.getByRole("button", { name: "Set away" }).click();
  await page.getByRole("img", { name: "Grace Hopper, Away" }).waitFor();
  assert.equal(await grace.count(), 0);
  await page.getByRole("img", { name: "Busy", exact: true }).waitFor();
  await page.close();
}, 45_000);

it("uses one tab stop for action avatars, links and overflow", async () => {
  const page = await newPage();
  await page.goto("/");
  const reviewers = page.getByRole("toolbar", { name: "Reviewers" });
  const nina = reviewers.getByRole("button", { name: "Nina Shah, Online" });
  const will = reviewers.getByRole("link", { name: "Will Park" });
  const more = reviewers.getByRole("button", { name: "3 more" });
  await nina.waitFor();
  assert.equal(
    await reviewers.getAttribute("aria-description"),
    "Use arrow keys to move between avatars",
  );
  await page.keyboard.press("Tab");
  assert.isTrue(await nina.evaluate((e) => e === document.activeElement));
  const hint = reviewers
    .locator('[popover="manual"]:popover-open')
    .filter({ hasText: "to navigate" });
  await hint.waitFor();
  await page.keyboard.press("Enter");
  await page
    .getByText("All reviewers", { exact: true })
    .waitFor({ state: "hidden" });
  await page.keyboard.press("ArrowRight");
  await hint.waitFor({ state: "detached" });
  await page.getByText("View avatar examples").waitFor();
  assert.isTrue(await will.evaluate((e) => e === document.activeElement));
  assert.equal(await will.getAttribute("href"), "/components/avatar");
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "3 more",
  );
  await more.click();
  await page.getByText("All reviewers", { exact: true }).waitFor();
  await page.close();
}, 45_000);

it("shows the status explanation on keyboard focus and the static thumbnail label on hover", async () => {
  const page = await newPage();
  await page.goto("/");
  const dot = page.getByRole("img", { name: "Available" });
  await dot.focus();
  await page.getByText("Ready for calls").waitFor();
  await page.keyboard.press("Escape");
  await page.getByText("Ready for calls").waitFor({ state: "hidden" });
  await page.getByRole("group", { name: "proposal.png" }).hover();
  await page.getByText("proposal.png").waitFor();
  await page.close();
}, 45_000);

it("shows the thumbnail label from the remove button without opening the picture", async () => {
  const page = await newPage();
  await page.goto("/");
  const remove = page.getByRole("button", { name: "Remove dusk.png" });
  await remove.focus();
  await page
    .locator(".astryx-tooltip[data-open]")
    .filter({ hasText: "dusk.png" })
    .waitFor();
  await remove.press("Enter");
  await remove.waitFor({ state: "detached" });
  await page.getByText("Nothing opened").waitFor();
  await page.close();
}, 45_000);

it("shares the host's tab stop and exposes custom avatar descriptions", async () => {
  const page = await newPage();
  await page.goto("/");
  const person = page.getByRole("img", { name: "Lee", exact: true });
  assert.equal(await person.getAttribute("aria-description"), "Staff Engineer");
  const host = page.getByRole("button", {
    name: /Review.*Available.*In office/u,
  });
  const dot = host.locator(".astryx-status-dot");
  assert.isNull(await dot.getAttribute("tabindex"));
  await dot.hover();
  await page
    .locator(".astryx-tooltip[data-open]")
    .filter({ hasText: "In office" })
    .waitFor();
  await page.close();
}, 45_000);
