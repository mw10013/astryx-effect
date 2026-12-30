import { assert, beforeAll, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { type Browser, type CDPSession, chromium, type Page } from "playwright";

import { compare, keyOf } from "#scripts/lib/parity-facts/compare.ts";
import {
  explain,
  findPatches,
  matcherOf,
} from "#scripts/lib/parity-facts/patches.ts";
import { read } from "#scripts/lib/parity-facts/read.ts";
import { capture } from "#scripts/lib/parity-facts/snapshot.ts";
import { Failure, judge, Outcome } from "#scripts/lib/parity-verdict.ts";

import { HARMLESS, type Pair } from "./parity-facts/fixtures.ts";
import { PLANTED } from "./parity-facts/planted.ts";

interface Tab {
  readonly page: Page;
  readonly cdp: CDPSession;
}

let browser: Browser;
let tabs: { readonly astryx: Tab; readonly port: Tab };

const openTab = async (): Promise<Tab> => {
  const page = await browser.newPage({
    viewport: { width: 400, height: 300 },
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  return { page, cdp };
};

beforeAll(async () => {
  browser = await chromium.launch();
  tabs = { astryx: await openTab(), port: await openTab() };
  return () => browser.close();
}, 30_000);

const look = Effect.fnUntraced(function* (tab: Tab, content: string) {
  yield* Effect.promise(() => tab.page.setContent(content));
  const painted = read(yield* capture(tab.page, tab.cdp), {
    viewportOnly: false,
  });
  const picture = yield* Effect.promise(() => tab.page.screenshot());
  return { painted, picture };
});

const differencesOf = Effect.fnUntraced(function* ({ astryx, port }: Pair) {
  const mine = yield* look(tabs.astryx, astryx);
  const theirs = yield* look(tabs.port, port);
  const { compared, differences } = compare(mine.painted, theirs.painted);
  const patches = yield* findPatches(mine.picture, theirs.picture);
  const matches = yield* matcherOf(
    mine.picture,
    theirs.picture,
    differences,
    patches,
  );
  const outcome = Outcome.Compared({
    compared,
    drawn: {
      astryx: mine.painted.facts.length,
      effect: theirs.painted.facts.length,
    },
    ...explain({
      astryx: mine.painted,
      port: theirs.painted,
      differences,
      patches,
      matches,
    }),
    pageErrors: [],
    unread: [],
  });
  return judge({
    item: { expectedDiff: null },
    platform: process.platform,
    neutral: outcome,
    marker: outcome,
  }).failures.map((failure) => {
    assert(Failure.$is("Undeclared")(failure), failure._tag);
    return failure.difference;
  });
});

describe("a difference a person sees", () => {
  for (const planted of PLANTED) {
    it.effect(`reports ${planted.name}`, () =>
      Effect.gen(function* () {
        const differences = yield* differencesOf(planted);
        assert.deepStrictEqual(
          differences
            .map(({ thing, change }) => `${thing}: ${change}`)
            .toSorted(),
          [...planted.expected].toSorted(),
          differences.map(keyOf).join("\n"),
        );
      }),
    );
  }

  it.effect("names both colors of a changed underline", () =>
    Effect.gen(function* () {
      const planted = PLANTED.find(
        ({ name }) => name === "a link's underline in red",
      );
      assert.isDefined(planted);
      assert.deepStrictEqual((yield* differencesOf(planted)).map(keyOf), [
        'text "the guide": decoration color, #99c8ff in Astryx, #ff0000 in the port',
      ]);
    }),
  );
});

describe("one look written two ways", () => {
  for (const harmless of HARMLESS) {
    it.effect(`says nothing of ${harmless.name}`, () =>
      Effect.gen(function* () {
        assert.deepStrictEqual((yield* differencesOf(harmless)).map(keyOf), []);
      }),
    );
  }
});

it.effect("lists a color syntax it can't read", () =>
  Effect.gen(function* () {
    const content = `<!doctype html><body style="margin:0"><div style="width:40px;height:40px;background:lab(50% 40 59)"></div></body>`;
    const { painted } = yield* look(tabs.astryx, content);
    assert.deepStrictEqual(painted.unread, ["lab(50 40 59)"]);
  }),
);

it.effect("lists a gradient it can't read", () =>
  Effect.gen(function* () {
    const content = `<!doctype html><body style="margin:0"><div style="width:40px;height:40px;background:linear-gradient(lab(50% 40 59), lab(70% 40 59))"></div></body>`;
    const { painted } = yield* look(tabs.astryx, content);
    assert.deepStrictEqual(painted.unread, ["lab(50 40 59)", "lab(70 40 59)"]);
  }),
);
