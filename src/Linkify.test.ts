import { assert, describe, it } from "@effect/vitest";

import { linkify, type LinkifyPattern } from "./Linkify.ts";

const task: LinkifyPattern = {
  pattern: /\bT(?<id>\d+)\b/u,
  href: ({ groups }) => `https://tasks.example.com/${groups?.id ?? ""}`,
};

const link = (href: string, label = href, isExternal = true) => ({
  href,
  label,
  isExternal,
});

describe("linkify", () => {
  it("leaves text without a link alone", () => {
    assert.deepStrictEqual(linkify("Hello world"), ["Hello world"]);
    assert.deepStrictEqual(linkify(""), []);
  });

  it("finds URLs and email addresses", () => {
    assert.deepStrictEqual(
      linkify("See https://a.com/x?y=1 or mail first.last+tag@b.co.uk now"),
      [
        "See ",
        link("https://a.com/x?y=1"),
        " or mail ",
        link("mailto:first.last+tag@b.co.uk", "first.last+tag@b.co.uk", false),
        " now",
      ],
    );
  });

  it.each([".", "!", "?", ":", ")", ",", "..."])(
    "leaves the sentence's %s out of the URL",
    (mark) => {
      assert.deepStrictEqual(linkify(`Read https://a.com/b.html${mark}`), [
        "Read ",
        link("https://a.com/b.html"),
        mark,
      ]);
    },
  );

  it("finds the app's patterns, each time they occur", () => {
    assert.deepStrictEqual(linkify("T1, then T22", { patterns: [task] }), [
      link("https://tasks.example.com/1", "T1", false),
      ", then ",
      link("https://tasks.example.com/22", "T22", false),
    ]);
  });

  it("prefers the app's pattern over a URL at the same place", () => {
    const review: LinkifyPattern = {
      pattern: /https:\/\/example\.com\/D(?<id>\d+)/gu,
      href: ([url]) => url,
      label: ({ groups }) => `D${groups?.id ?? ""}`,
    };
    assert.deepStrictEqual(
      linkify("https://example.com/D7", { patterns: [review] }),
      [link("https://example.com/D7", "D7", false)],
    );
  });

  it("finds every link with a pattern the app has already used", () => {
    const issue: LinkifyPattern = {
      pattern: /#\d+/gu,
      href: ([match]) => match,
    };
    issue.pattern.lastIndex = 8;
    assert.deepStrictEqual(linkify("Fixes #12", { patterns: [issue] }), [
      "Fixes ",
      link("#12", "#12", false),
    ]);
  });

  it("can leave URLs as text", () => {
    assert.deepStrictEqual(linkify("https://a.com", { hasBuiltins: false }), [
      "https://a.com",
    ]);
  });

  it("reads a long word in linear time", () => {
    const text = "a".repeat(100_000);
    const start = performance.now();
    assert.deepStrictEqual(linkify(text), [text]);
    assert.isBelow(performance.now() - start, 500);
  });
});
