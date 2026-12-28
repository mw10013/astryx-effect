import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type * as Html from "effect/ui/html/Html";
import { chromium } from "playwright";

import { Field, type FieldProps } from "#astryx-effect/Field.ts";

import { renderView } from "./view.ts";

/** The group's description, once a browser has found it by the label. */
const describePlan = (props: Omit<FieldProps, "label">) =>
  renderView((h: Html.H<never>) =>
    Field(h, { label: "Plan", ...props }, h.button.children("Growth")),
  ).pipe(
    Effect.flatMap((html) =>
      Effect.promise(async () => {
        const browser = await chromium.launch();
        try {
          const page = await browser.newPage();
          await page.setContent(html);
          return await page
            .getByRole("group", { name: "Plan" })
            .evaluate((group) =>
              (group.getAttribute("aria-describedby") ?? "")
                .split(" ")
                .map((id) => document.querySelector(`#${id}`)?.textContent),
            );
        } finally {
          await browser.close();
        }
      }),
    ),
  );

describe("Field", () => {
  it.effect("describes its named group by the description and the error", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* describePlan({
          description: "Change it later",
          props: { invalid: true },
          error: "Pick a plan",
        }),
        ["Change it later", "Pick a plan"],
      );
    }),
  );

  it.effect("describes its named group by a warning", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* describePlan({
          status: { type: "warning", message: "Growth ends in May" },
        }),
        ["Growth ends in May"],
      );
    }),
  );
});
