import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("code-diff");

it("anchors a keyboard-selected review note to one version and collapses the file", async () => {
  const page = await newPage();
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "src/workerPolicy.ts" });
  await trigger.waitFor();
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  await page.getByRole("button", { name: "Old line 2" }).press("Enter");
  await page.getByText("Confirm the previous retry limit.").waitFor();
  const changed = page.getByRole("button", { name: "New line 2" });
  await changed.press("Enter");
  await page.getByText("Check the delay against the queue timeout.").waitFor();
  assert.equal(
    await page.getByText("Check the delay against the queue timeout.").count(),
    1,
  );
  await trigger.press("Space");
  await changed.waitFor({ state: "hidden" });
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  await trigger.press("Enter");
  await changed.waitFor();
  await page.getByText("Check the delay against the queue timeout.").waitFor();
}, 60_000);
