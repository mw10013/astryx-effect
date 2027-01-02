import { assert, describe, it, vi } from "@effect/vitest";
import type { BrowserContextOptions, Locator, Page } from "playwright";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("table-inbox");

const PHONE = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
};

const inbox = async (
  options: BrowserContextOptions,
  use: (page: Page) => Promise<void>,
) => {
  const page = await newPage({
    viewport: { width: 1280, height: 900 },
    ...options,
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  await row(page, "Priya Raman").waitFor();
  await use(page);
  assert.deepStrictEqual(errors, []);
  await page.close();
};

const row = (page: Page, sender: string) =>
  page.locator("tbody tr").filter({ hasText: sender });
const pane = (page: Page) =>
  page.getByRole("complementary", { name: "Conversation" });
const subject = (page: Page, name: string) =>
  page.getByRole("heading", { name });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const composer = (page: Page) =>
  page.getByRole("dialog", { name: "New message" });
const recipient = (page: Page) =>
  composer(page).getByRole("combobox", { name: "Recipient" });

const chip = (page: Page, name: string) =>
  composer(page).locator(".astryx-token").filter({ hasText: name });

const waitForFocusOn = (target: Locator) =>
  vi.waitFor(async () => {
    assert.isTrue(
      await target.evaluate((element) => element === document.activeElement),
    );
  });
const waitForFocus = (page: Page, matches: string) =>
  page.waitForFunction(
    (selector) => document.activeElement?.matches(selector) === true,
    matches,
  );

const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

describe("table-inbox", () => {
  it("opens a thread by pointer and by keyboard, at its newest message", async () => {
    await inbox({}, async (page) => {
      await subject(page, "Checkout returns 502 for EU customers").waitFor();

      await row(page, "Hannah Lindqvist").getByText("Homepage").click();
      await subject(page, "Homepage refresh").waitFor();
      const messages = pane(page).locator("button[aria-expanded]");
      assert.deepStrictEqual(
        await messages.evaluateAll((all) => all.map((one) => one.ariaExpanded)),
        ["false", "false", "false", "false", "true"],
      );
      await messages.first().click();
      assert.strictEqual(
        await messages.first().getAttribute("aria-expanded"),
        "true",
      );

      await row(page, "Hannah Lindqvist").focus();
      await page.keyboard.press("ArrowDown");
      await waitForFocusOn(row(page, "Owen Baptiste"));
      await page.keyboard.press("Enter");
      await subject(page, "Seat count says 145").waitFor();

      await button(page, "Close conversation").click();
      await pane(page).waitFor({ state: "detached" });
      await waitForFocusOn(row(page, "Owen Baptiste"));
    });
  }, 60_000);

  it("marks the unread conversations and counts them on the tabs", async () => {
    await inbox({}, async (page) => {
      await page.getByText("3 unread of 9 conversations").waitFor();
      assert.deepStrictEqual(
        await page
          .locator("tbody tr")
          .evaluateAll((rows) =>
            rows.map(
              (one) => one.querySelector('[aria-label="Unread"]') !== null,
            ),
          ),
        [true, true, true, false, false, false, false, false, false],
      );
      assert.deepStrictEqual(await page.getByRole("tab").allInnerTexts(), [
        "Inbox\n3\nunread",
        "Escalations\n1\nunread",
        "Waiting",
        "Resolved\n1\nunread",
      ]);
      await page.getByRole("tab", { name: "Escalations" }).click();
      await row(page, "Marcus Feld").waitFor({ state: "detached" });
      await row(page, "Priya Raman").waitFor();
    });
  }, 60_000);

  it("acts on the selected conversations, and asks before deleting", async () => {
    await inbox({}, async (page) => {
      await button(page, "Close conversation").click();
      const pick = (sender: string) =>
        page.getByRole("checkbox", { name: `conversation from ${sender}` });
      const list = page.locator("thead");
      await pick("Marcus Feld").waitFor();
      const top = (await list.boundingBox())?.y;

      await pick("Marcus Feld").click();
      await page
        .getByText("1 conversation selected", { exact: true })
        .waitFor();
      await pick("Dana Osei").click();
      await page
        .getByText("2 conversations selected", { exact: true })
        .waitFor();
      assert.strictEqual((await list.boundingBox())?.y, top, "no jump");
      assert.strictEqual(await pane(page).count(), 0, "no thread opened");

      await button(page, "Archive").click();
      await page
        .getByText(
          "Demo: Archive would run on the selected conversations here",
          { exact: true },
        )
        .first()
        .waitFor();

      await button(page, "Delete").click();
      const dialog = page.getByRole("alertdialog", {
        name: "Delete the selected conversations?",
      });
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await dialog.waitFor({ state: "detached" });
      await button(page, "Delete").click();
      await dialog.getByRole("button", { name: "Delete" }).click();
      await page
        .getByText("Demo: the selected conversations would be deleted here", {
          exact: true,
        })
        .first()
        .waitFor();
      await dialog.waitFor({ state: "detached" });

      await button(page, "Unselect All").click();
      await page.getByRole("tab", { name: "Inbox" }).waitFor();
      assert.isFalse(await pick("Marcus Feld").isChecked());
      await waitForFocus(page, "h1");
    });
  }, 60_000);

  it("reveals a row's actions on hover, which leave the thread alone", async () => {
    await inbox({}, async (page) => {
      const archive = button(
        page,
        "Archive — SSO metadata rotation — need new certificate",
      );
      const isShown = () =>
        archive.evaluate((element) =>
          element.checkVisibility({ opacityProperty: true }),
        );
      assert.isFalse(await isShown());
      await row(page, "Marcus Feld").hover();
      await vi.waitFor(async () => {
        assert.isTrue(await isShown());
      });
      await archive.click();
      await page
        .getByText(/Demo: Archive would run on “SSO/u)
        .first()
        .waitFor();
      assert.isTrue(
        await subject(page, "Checkout returns 502").isVisible(),
        "the open thread stays",
      );
    });
  }, 60_000);

  it("writes a message to picked and to typed addresses", async () => {
    await inbox({}, async (page) => {
      await button(page, "Compose").click();
      await waitForFocus(page, '[role="combobox"]');
      await page.keyboard.type("aiko");
      await page.getByRole("option", { name: "Aiko Tanaka" }).click();
      await recipient(page).fill("new@person.example");
      await page
        .getByRole("option", { name: 'Create "new@person.example"' })
        .click();
      for (const name of ["Aiko Tanaka", "new@person.example"])
        await chip(page, name).waitFor();

      await button(page, "Cc").click();
      await composer(page).getByRole("combobox", { name: "Cc" }).waitFor();
      assert.strictEqual(await button(page, "Cc").count(), 0);
      await page.keyboard.type("copy@person.example");
      await page
        .getByRole("option", { name: 'Create "copy@person.example"' })
        .waitFor();
      assert.strictEqual(
        await composer(page).getByRole("combobox", { name: "Cc" }).inputValue(),
        "copy@person.example",
        "Cc has the focus",
      );
      await composer(page).getByRole("combobox", { name: "Cc" }).fill("");

      const title = composer(page).getByRole("textbox", { name: "Subject" });
      await title.pressSequentially("Helo");
      await title.press("ArrowLeft");
      await title.pressSequentially("l");
      assert.strictEqual(await title.inputValue(), "Hello");
      const body = composer(page).getByRole("textbox", { name: "Message" });
      await body.fill("Hi");

      await row(page, "Marcus Feld").getByText("SSO").click();
      await subject(page, "SSO metadata rotation").waitFor();
      assert.strictEqual(await body.inputValue(), "Hi", "it stays open");

      await body.press("Escape");
      await composer(page).waitFor({ state: "detached" });
      await button(page, "Compose").click();
      assert.strictEqual(await title.inputValue(), "Hello", "the draft waits");
      await button(page, "Send").click();
      await page
        .getByText("Demo: the message would send here", { exact: true })
        .first()
        .waitFor();
      await button(page, "Discard draft").click();
      await composer(page).waitFor({ state: "detached" });
      await button(page, "Compose").click();
      assert.strictEqual(await title.inputValue(), "");
    });
  }, 60_000);

  it("replies to the sender or to every customer, one draft a thread", async () => {
    await inbox({}, async (page) => {
      const title = composer(page).getByRole("textbox", { name: "Subject" });
      const body = composer(page).getByRole("textbox", { name: "Message" });
      await row(page, "Hannah Lindqvist").getByText("Homepage").click();
      await subject(page, "Homepage refresh").waitFor();
      await button(page, "Reply").click();
      await chip(page, "Hannah Lindqvist").waitFor();
      assert.strictEqual(
        await title.inputValue(),
        "Re: Homepage refresh — three directions for your review",
      );
      assert.strictEqual(await chip(page, "Ines Duarte").count(), 0);
      await body.fill("The second one.");
      await button(page, "Close composer").click();
      await composer(page).waitFor({ state: "detached" });

      await button(page, "Reply all").click();
      await chip(page, "Ines Duarte").waitFor();
      assert.strictEqual(
        await chip(page, "Elliot Nakamura").count(),
        0,
        "the team's own address is left out",
      );
      assert.strictEqual(await body.inputValue(), "The second one.");
      await button(page, "Close composer").click();
      await composer(page).waitFor({ state: "detached" });

      await row(page, "Dana Osei").getByText("Bulk export").click();
      await subject(page, "Re: Bulk export").waitFor();
      await button(page, "Reply").click();
      await chip(page, "Dana Osei").waitFor();
      assert.strictEqual(
        await title.inputValue(),
        "Re: Bulk export finished but the file is empty",
      );
      assert.strictEqual(await body.inputValue(), "");
    });
  }, 60_000);

  it("resizes the pane by drag and by keys, within its limits", async () => {
    await inbox({}, async (page) => {
      const handle = page.getByRole("separator", {
        name: "Resize conversation pane",
      });
      const width = async () => (await pane(page).boundingBox())?.width ?? 0;
      assert.closeTo(await width(), (1280 * 2) / 3, 2);

      const box = await handle.boundingBox();
      assert.isNotNull(box);
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      const before = await width();
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 60, y, { steps: 4 });
      await page.mouse.move(x + 100, y, { steps: 4 });
      await page.mouse.up();
      await vi.waitFor(async () => {
        assert.closeTo(await width(), before - 100, 0.5);
      });

      await handle.focus();
      const dragged = await width();
      await page.keyboard.press("ArrowLeft");
      await vi.waitFor(async () => {
        assert.isAbove(await width(), dragged);
      });
      await page.keyboard.press("Home");
      await vi.waitFor(async () => {
        assert.strictEqual(await width(), 440);
      });
      await page.keyboard.press("End");
      await vi.waitFor(async () => {
        assert.strictEqual(await width(), 1280 - 300);
      });
      assert.strictEqual(await overflow(page), 0);
    });
  }, 60_000);

  it("shows an attachment full size, and gives the focus back", async () => {
    await inbox({}, async (page) => {
      const file = pane(page).getByRole("button", {
        name: /northwind-checkout-eu\.png/u,
      });
      await file.click();
      const lightbox = page.getByRole("dialog");
      await lightbox
        .getByRole("img", { name: "Attachment: northwind-checkout-eu.png" })
        .waitFor();
      await page.keyboard.press("Escape");
      await lightbox.waitFor({ state: "detached" });
      await waitForFocusOn(file);
    });
  }, 60_000);

  it("shows one thread or the list on a phone, and moves the focus with it", async () => {
    await inbox(PHONE, async (page) => {
      assert.strictEqual(await overflow(page), 0);
      assert.strictEqual(
        await subject(page, "Checkout returns 502").count(),
        0,
        "it starts on the list",
      );
      await row(page, "Hannah Lindqvist").getByText("Homepage").tap();
      await subject(page, "Homepage refresh").waitFor();
      assert.strictEqual(await page.locator("table").count(), 0);
      assert.strictEqual(await overflow(page), 0);
      const back = button(page, "Inbox");
      await waitForFocusOn(back);
      await back.tap();
      await row(page, "Hannah Lindqvist").waitFor();
      await waitForFocusOn(row(page, "Hannah Lindqvist"));
    });
  }, 60_000);

  it("opens the composer as a sheet on a phone, and gives the focus back", async () => {
    await inbox(PHONE, async (page) => {
      await button(page, "Compose").tap();
      await waitForFocus(page, '[role="combobox"]');
      await page.waitForTimeout(600);
      const box = await composer(page).boundingBox();
      assert.isNotNull(box);
      assert.deepStrictEqual([box.x, box.width], [0, 390]);
      assert.closeTo(box.y + box.height, 844, 1);
      assert.strictEqual(await overflow(page), 0);
      await button(page, "Close composer").tap();
      await composer(page).waitFor({ state: "detached" });
      await waitForFocusOn(button(page, "Compose"));
    });
  }, 60_000);
});
