import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as Locator from "effect/ui/testing/Locator";
import * as TestHost from "effect/ui/testing/TestHost";

import { template as dialogWizard } from "#site/templates/form-wizard-dialog/index.ts";
import { template as wizard } from "#site/templates/form-wizard/index.ts";

import { viewHost } from "./view.ts";

const button = (name: string) => HtmlLocator.role("button", { name });
const textbox = (name: string) => HtmlLocator.role("textbox", { name });
const requiredTextbox = (label: string) =>
  HtmlLocator.role("textbox", {
    name: new RegExp(`^${label}.*Required$`, "u"),
  });
const heading = (name: string) => HtmlLocator.role("heading", { name });
const checkbox = (name: string) => HtmlLocator.role("checkbox", { name });

const TERMS =
  "I agree to the Terms of Service and the Data Processing Addendum";

describe("form-wizard", () => {
  const Page = viewHost((h) => h.div.children(wizard.render(h)));

  it.effect("holds an invalid step, then walks to the end", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.type(requiredTextbox("Workspace name"), "");
      yield* play.expect(Locator.text("Enter a name")).toBeAbsent();
      yield* play.click(button("Next"));
      yield* play.expect(heading("Workspace details")).toExist();
      yield* play
        .expect(Locator.text("Enter a name for the workspace."))
        .toExist();

      yield* play.type(requiredTextbox("Workspace name"), "Acme");
      yield* play.submit(requiredTextbox("Workspace name"));
      yield* play.expect(heading("Invite your team")).toBeFocused();
      yield* play.click(button("Back"));
      yield* play.expect(requiredTextbox("Workspace name")).toHaveValue("Acme");

      yield* play.click(button("Next"));
      yield* play.click(button("Next"));
      yield* play.click(button("Next"));
      yield* play.expect(heading("Review and create")).toExist();
      yield* play.click(button("Create workspace"));
      yield* play
        .expect(Locator.text("Accept the terms to create the workspace."))
        .toExist();
      yield* play.click(checkbox(TERMS));
      yield* play.click(button("Create workspace"));
      yield* play
        .expect(Locator.text("Demo: your workspace would be created here"))
        .toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("clears a skipped step, which would block on its own", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(button("Next"));
      yield* play.type(textbox("Email addresses"), "nope");
      yield* play.click(button("Next"));
      yield* play
        .expect(Locator.text("Not a valid email address: nope"))
        .toExist();
      yield* play.click(button("Skip"));
      yield* play.expect(heading("Choose a plan")).toExist();
      yield* play.click(button("Back"));
      yield* play.expect(textbox("Email addresses")).toHaveValue("");
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("sends the last step back to one the stepper passed over", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.type(requiredTextbox("Workspace name"), "");
      yield* play.click(button("Go to step 4: Review"));
      yield* play.expect(Locator.text("1 step needs attention")).toExist();
      yield* play.click(checkbox(TERMS));
      yield* play.click(button("Create workspace"));
      yield* play.expect(heading("Workspace details")).toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );
});

describe("form-wizard-dialog", () => {
  const Page = viewHost((h) => h.div.children(dialogWizard.render(h)));
  const name = requiredTextbox("Report name");

  it.effect("holds an invalid step, then schedules the report", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(button("Schedule a report"));
      yield* play.click(button("Continue"));
      yield* play.expect(Locator.text("Give the report a name.")).toExist();
      yield* play
        .expect(Locator.text("One problem above needs fixing first."))
        .toExist();

      yield* play.type(name, "Weekly review");
      yield* play.click(button("Continue"));
      yield* play.expect(name).toBeAbsent();
      yield* play.click(button("Back"));
      yield* play.expect(name).toHaveValue("Weekly review");

      yield* play.click(button("Continue"));
      yield* play.click(button("Continue"));
      yield* play.expect(Locator.text("Pick a start date.")).toExist();
      const firstRun = requiredTextbox("First run");
      yield* play.type(firstRun, "12/01/2026");
      yield* play.keydown(firstRun, "Enter");
      yield* play.click(button("Continue"));
      yield* play.click(button("Schedule report"));
      yield* play
        .expect(Locator.text("Weekly review is scheduled · Mondays at 08:00"))
        .toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("starts clean after a closed run", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(button("Schedule a report"));
      yield* play.type(name, "Abandoned");
      yield* play.click(button("Close"));
      yield* play.click(button("Schedule a report"));
      yield* play.expect(name).toHaveValue("");
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
