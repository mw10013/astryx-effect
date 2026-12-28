import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Component from "effect/ui/Component";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as Form from "effect/ui/kit/Form";
import * as Locator from "effect/ui/testing/Locator";
import * as Story from "effect/ui/testing/Story";
import * as TestHost from "effect/ui/testing/TestHost";

import type { Template } from "#site/templates.ts";
import { CheckoutWizard } from "#site/templates/checkout-wizard/CheckoutWizard.ts";
import { template as checkoutWizard } from "#site/templates/checkout-wizard/index.ts";

import { viewHost } from "./view.ts";

const mount = ({ render }: Template) =>
  HtmlPlay.make(
    viewHost((h) => h.div.children(render(h))),
    {},
  );

const textbox = (name: string) => HtmlLocator.role("textbox", { name });
const button = (name: string | RegExp) => HtmlLocator.role("button", { name });
const heading = (name: string) => HtmlLocator.role("heading", { name });

const SHIPPING = {
  Email: "ada@example.org",
  "First name": "Ada",
  "Last name": "Lovelace",
  "Street address": "1 Main Street",
  City: "Portland",
  "ZIP code": "97205",
};

const CARD = {
  "Card number": "4242 4242 4242 4242",
  "Name on card": "Ada Lovelace",
  Expiry: "12/30",
  CVC: "123",
};

describe("checkout-wizard", () => {
  it.effect("walks every step, held by errors and keeping the draft", () =>
    Effect.gen(function* () {
      const play = yield* mount(checkoutWizard);
      const fill = (values: Record<string, string>) =>
        Effect.forEach(Object.entries(values), ([name, value]) =>
          play.type(textbox(name), value),
        );
      yield* play.click(button("Continue"));
      yield* play.expect(heading("Where should it go?")).toExist();
      yield* play.click(button("Continue"));
      yield* play
        .expect(textbox("Email"))
        .toHaveAttribute("aria-invalid", "true");
      yield* fill(SHIPPING);
      yield* play.click(HtmlLocator.role("combobox", { name: "State" }));
      yield* play.click(HtmlLocator.role("option", { name: "Oregon" }));
      yield* play.click(button("Continue"));
      yield* play.expect(heading("How fast do you need it?")).toExist();
      yield* play.click(button("Back"));
      yield* play.expect(textbox("Email")).toHaveValue(SHIPPING.Email);
      yield* play.click(button("Continue"));
      yield* play.click(button("Continue"));
      yield* play.click(button("Pay $332.64"));
      yield* play
        .expect(textbox("Card number"))
        .toHaveAttribute("aria-invalid", "true");
      yield* fill(CARD);
      yield* play.click(button("Pay $332.64"));
      yield* play.expect(heading("Thanks for your order")).toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("stops a jump ahead at the first step with errors", () =>
    Effect.gen(function* () {
      const story = yield* Story.make(CheckoutWizard, {});
      story
        .send({ _tag: "PressedStep", step: 3 })
        .expectExact(Form.FormFocusInvalid);
      assert.strictEqual(story.model.step, 1);
      assert.strictEqual(story.model.attemptedSteps, 2);
      story.resolve(Form.FormFocusInvalid, Component.noop);
      story
        .send({ _tag: "PressedStep", step: 0 })
        .expectExact(HtmlCommand.Focus);
      assert.strictEqual(story.model.step, 0);
      story.resolve(HtmlCommand.Focus, { found: true });
    }),
  );

  it.effect("holds an empty cart", () =>
    Effect.gen(function* () {
      const story = yield* Story.make(CheckoutWizard, {});
      for (const item of ["mug", "plate", "bowl"] as const)
        story.send({ _tag: "ChangedQuantity", item, quantity: 0 });
      story.send({ _tag: "SubmittedStep" });
      assert.strictEqual(story.model.step, 0);
    }),
  );

  it.effect("takes a checked promo code off the total", () =>
    Effect.gen(function* () {
      const play = yield* mount(checkoutWizard);
      const applied = Locator.text("WELCOME10 · 10% off applied.");
      yield* play.type(textbox("Promo code"), "welcome10");
      yield* play.expect(applied).toBeAbsent();
      yield* play.keydown(textbox("Promo code"), "Enter");
      yield* play.expect(applied).toExist();
      yield* play.expect(Locator.text("−$30.80")).toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
