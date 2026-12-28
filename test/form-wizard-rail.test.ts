import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as Locator from "effect/ui/testing/Locator";
import * as TestHost from "effect/ui/testing/TestHost";

import { template as inline } from "#site/templates/form-wizard-inline/index.ts";
import { template as vertical } from "#site/templates/form-wizard-vertical/index.ts";

import { clientPages } from "./browser.ts";
import { viewHost } from "./view.ts";

const button = (name: string | RegExp) => HtmlLocator.role("button", { name });
const checkbox = (name: RegExp) => HtmlLocator.role("checkbox", { name });
const textbox = (name: RegExp) => HtmlLocator.role("textbox", { name });
const heading = (name: string) => HtmlLocator.role("heading", { name });

describe("FormWizardInline", () => {
  const Page = viewHost((h) => h.div.children(inline.render(h)));

  it.effect("stays on a step with a problem and shows it", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(checkbox(/^Pull requests/u));
      yield* play.click(button("Continue"));
      yield* play.expect(Locator.text(/^Pick at least one event/u)).toExist();
      yield* play.expect(button("Start checks")).toBeAbsent();
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("keeps the answers when going back", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(checkbox(/^Release tags/u));
      yield* play.click(button("Continue"));
      yield* play.click(checkbox(/^Lint/u));
      yield* play.click(button("Back"));
      yield* play
        .expect(checkbox(/^Release tags/u))
        .toHaveAttribute("aria-checked", "true");
      yield* play.click(button("Continue"));
      yield* play
        .expect(checkbox(/^Lint/u))
        .toHaveAttribute("aria-checked", "false");
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect(
    "halts at a failed check, then runs through to the end once it is fixed",
    () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(Page, {});
        yield* play.click(button("Continue"));
        yield* play.click(checkbox(/^End-to-end tests/u));
        yield* play.click(button("Start checks"));
        yield* TestClock.adjust("1 minute");
        yield* play
          .expect(Locator.text("End-to-end tests ran out of memory"))
          .toExist();
        yield* play.click(button("Back to the pipeline"));
        yield* play.click(checkbox(/^End-to-end tests/u));
        yield* play.click(button("Start checks"));
        yield* TestClock.adjust("1 minute");
        yield* play.click(button("Enable continuous integration"));
        yield* play
          .expect(Locator.text("Continuous integration is on"))
          .toExist();
      }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("drops the running checks when a finished step is reopened", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(button("Continue"));
      yield* play.click(button("Start checks"));
      yield* TestClock.adjust("1 second");
      yield* play.click(button(/Repository/u));
      yield* TestClock.adjust("1 minute");
      yield* play.expect(button("Continue")).toExist();
      yield* play.expect(button("Enable continuous integration")).toBeAbsent();
    }).pipe(Effect.provide(TestHost.layer())),
  );
});

describe("FormWizardVertical", () => {
  const Page = viewHost((h) => h.div.children(vertical.render(h)));

  it.effect("stays on a step with a problem and shows it", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.type(textbox(/^Book title/u), "");
      yield* play.click(button("Continue"));
      yield* play
        .expect(
          Locator.text("Enter the title as it should appear in the store."),
        )
        .toExist();
      yield* play.expect(heading("Book details")).toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("returns to the first broken step, then submits", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(button(/Finalize and submit/u));
      yield* play.click(checkbox(/^This is the final audio/u));
      yield* play.click(button("Submit for review"));
      yield* play.expect(heading("Payouts and agreements")).toExist();
      yield* play
        .expect(Locator.text("Link a Stripe account to receive payouts."))
        .toExist();
      yield* play.click(checkbox(/^Distribution Agreement/u));
      yield* play.click(checkbox(/^Content Policy/u));
      yield* play.click(checkbox(/^Tax certification/u));
      yield* play.click(button("Continue"));
      yield* play.expect(button("Connect Stripe")).toBeFocused();
      yield* play.click(button("Connect Stripe"));
      yield* play.click(button("Continue"));
      yield* play.click(button("Submit for review"));
      yield* play
        .expect(
          Locator.text(
            "Demo: your audiobook would be submitted for review here",
          ),
        )
        .toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("explains the focused field beside the form", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      const tip = Locator.text("Good for a hook, poor for a second title.");
      yield* play.click(textbox(/^Subtitle/u));
      yield* play.expect(tip).toExist();
      yield* play.click(HtmlLocator.role("combobox", { name: /^Language/u }));
      yield* play.expect(tip).toBeAbsent();
    }).pipe(Effect.provide(TestHost.layer())),
  );
});

describe("focus in a browser", () => {
  const newPage = clientPages("form-wizard-rail");

  it("moves to the first problem, then to the next step, and back keeps the draft", async () => {
    const page = await newPage();
    await page.goto("/");
    const title = page.getByRole("textbox", { name: "Book title" });
    await title.fill("");
    await page.getByRole("button", { name: "Continue" }).click();
    await title.and(page.locator(":focus")).waitFor();
    await page.keyboard.type("Aldergate");
    await page.keyboard.press("Enter");
    await page.locator("h1:focus", { hasText: "Distribution" }).waitFor();
    await page.getByRole("button", { name: "Back" }).click();
    await page.locator("h1:focus", { hasText: "Book details" }).waitFor();
    assert.strictEqual(await title.inputValue(), "Aldergate");
  });

  it("stays by the cover when it goes and comes back, and Enter keeps the new file", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Remove cover" }).click();
    await page
      .locator("[tabindex='-1']:focus")
      .getByRole("button", { name: "Crop image" })
      .waitFor();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByText("Drop a cover here").click(),
    ]);
    await chooser.setFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from("PNG"),
    });
    await page.locator("button:focus", { hasText: "cover.png" }).waitFor();
    await page.getByRole("textbox", { name: "Book title" }).press("Enter");
    await page.locator("h1:focus", { hasText: "Distribution" }).waitFor();
    await page.getByRole("button", { name: "Back" }).click();
    await page.getByText("cover.png").waitFor();
  });

  it("picks the match on Enter in the categories search", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("combobox", { name: /Categories/u }).click();
    await page.keyboard.type("Rom");
    await page.getByRole("option", { name: "Romance" }).waitFor();
    await page.keyboard.press("Enter");
    await page
      .getByRole("option", { name: "Romance", selected: true })
      .waitFor();
    await page.getByRole("heading", { name: "Book details" }).waitFor();
  });

  it("stays in the column while the checks hand over", async () => {
    const page = await newPage();
    await page.clock.install();
    await page.goto("/?inline");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Start checks" }).click();
    await page.clock.runFor("01:00");
    const steps = page.locator("[tabindex='-1']:focus");
    await steps.getByRole("button", { name: /^Enable/u }).waitFor();
  });
});
