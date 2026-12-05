import {
  colorVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { findShowcase } from "./showcase.ts";

const ExampleTab = Schema.Literals(["preview", "code"]);

const ExampleTabList = makeTabList({ value: ExampleTab });

const ExampleMessage = UiSchema.TaggedEnum({
  SelectedTab: { value: ExampleTab },
});

const styles = stylex.create({
  // A stack's own `display` beats the `hidden` attribute.
  hidden: { display: "none" },
  // There is no CodeBlock port, so the source is a plain, unhighlighted
  // `<pre>`.
  code: {
    margin: 0,
    padding: spacingVars["--spacing-4"],
    overflowX: "auto",
    fontFamily: typographyVars["--font-family-code"],
    fontSize: typeScaleVars["--text-code-size"],
    lineHeight: typeScaleVars["--text-code-leading"],
    color: colorVars["--color-text-primary"],
    tabSize: 2,
  },
});

/**
 * One example of a showcase in a Preview and a Code tab. The preview stays
 * mounted under Code, so the example keeps its state.
 */
export const Example = Html.component({
  name: "Example",
  props: Schema.Struct({ slug: Schema.String, id: Schema.String }),
  model: Schema.Struct({ tab: ExampleTab }),
  message: ExampleMessage,
}).make({
  init: () => ({ tab: "preview" as const }),
  update: ($, { value }) => $.evolve({ tab: value }),
  view: (h, model) => {
    const example = findShowcase(h.props.slug)?.examples.find(
      ({ id }) => id === h.props.id,
    );
    if (example === undefined) {
      throw new Error(`No example ${h.props.slug}/${h.props.id}`);
    }
    return VStack(h, { gap: 2 }).children(
      ExampleTabList(
        h,
        {
          "aria-label": example.title,
          props: { value: model.tab },
          onEmit: {
            Selected: ({ value }) => ExampleMessage.SelectedTab({ value }),
          },
        },
        [
          { value: "preview", label: "Preview" },
          { value: "code", label: "Code" },
        ],
      ),
      Card(h, { padding: 0 }).children(
        HStack(h, {
          hAlign: "center",
          vAlign: "center",
          wrap: "wrap",
          padding: 6,
          minHeight: 160,
          xstyle: model.tab === "preview" ? undefined : styles.hidden,
        })
          .attr("role", "tabpanel")
          .attr("aria-label", "Preview")
          .attr("hidden", model.tab === "preview" ? undefined : "")
          .children(example.render(h)),
        h.pre
          .class(stylex.props(styles.code).className ?? "")
          .attr("role", "tabpanel")
          .attr("aria-label", "Code")
          .attr("hidden", model.tab === "code" ? undefined : "")
          .children(h.code.children(example.code)),
      ),
    );
  },
});
