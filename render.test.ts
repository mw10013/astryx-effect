import { assert, describe, it } from "@effect/vitest";
import * as Html from "effect/ui/html/Html";

import { Button } from "./Button.ts";
import { HStack } from "./HStack.ts";
import { IconButton } from "./IconButton.ts";
import { Stack } from "./Stack.ts";
import { Text } from "./Text.ts";

// The components' `h`, outside a component.
const h = Html.tags as unknown as Html.H<never>;

describe("Stack", () => {
  it("carries Astryx's theme class and data attributes", () => {
    const { elementAttrs, tag } = HStack(h, { gap: 2, wrap: "wrap" });
    assert.strictEqual(tag, "div");
    assert.include(elementAttrs.class.split(" "), "astryx-stack");
    assert.strictEqual(elementAttrs["data-direction"], "horizontal");
    assert.strictEqual(elementAttrs["data-gap"], "2");
    assert.strictEqual(elementAttrs["data-wrap"], "wrap");
  });

  it("sets its sizes inline, numbers in pixels", () => {
    const stack = Stack(h, { width: 120, maxWidth: "50%", as: "section" });
    assert.strictEqual(stack.tag, "section");
    assert.strictEqual(stack.elementAttrs.style, "width:120px;max-width:50%");
  });

  it("leaves out the style attribute when nothing is inline", () => {
    assert.isUndefined(Stack(h).elementAttrs.style);
  });
});

describe("Text", () => {
  it("defaults a supporting text to the secondary color", () => {
    const { elementAttrs, tag } = Text(h, { type: "supporting" });
    assert.strictEqual(tag, "span");
    assert.include(elementAttrs.class.split(" "), "astryx-text");
    assert.strictEqual(elementAttrs["data-type"], "supporting");
    assert.strictEqual(elementAttrs["data-color"], "secondary");
    assert.isUndefined(elementAttrs["data-size"]);
  });

  it("clamps to several lines with an inline line clamp", () => {
    assert.strictEqual(
      Text(h, { maxLines: 3 }).elementAttrs.style,
      "-webkit-line-clamp:3",
    );
  });
});

describe("Button", () => {
  it("carries Astryx's theme class and data attributes", () => {
    const { elementAttrs, tag } = Button(h, {
      label: "Delete",
      variant: "destructive",
    });
    assert.strictEqual(tag, "button");
    assert.include(elementAttrs.class.split(" "), "astryx-button");
    assert.strictEqual(elementAttrs["data-variant"], "destructive");
    assert.strictEqual(elementAttrs["data-size"], "md");
    assert.strictEqual(elementAttrs.type, "button");
    assert.isUndefined(elementAttrs["aria-label"]);
  });

  it("names an icon-only button with its label", () => {
    const { elementAttrs } = IconButton(h, {
      label: "Close",
      icon: "×",
      variant: "ghost",
      size: "sm",
    });
    assert.strictEqual(elementAttrs["aria-label"], "Close");
    assert.strictEqual(elementAttrs["data-astryx-edge-comp"], "");
  });
});
