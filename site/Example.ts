import * as stylex from "@stylexjs/stylex";
import { Card } from "astryx-effect/Card.ts";
import { CodeBlock, CopyCode } from "astryx-effect/CodeBlock.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { findShowcase } from "./showcase.ts";

const ExampleTab = Schema.Literals(["preview", "code"]);

const ExampleTabList = makeTabList({ value: ExampleTab });

const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);

const ExampleMessage = UiSchema.TaggedEnum({
  SelectedTab: { value: ExampleTab },
  PressedCopy: {},
  ChangedCopyStatus: { status: CopyStatus },
});

const styles = stylex.create({
  // A stack's own `display` beats the `hidden` attribute.
  hidden: { display: "none" },
});

const findExample = ({
  slug,
  id,
}: {
  readonly slug: string;
  readonly id: string;
}) => {
  const example = findShowcase(slug)?.examples.find(
    (candidate) => candidate.id === id,
  );
  if (example === undefined) {
    throw new Error(`No example ${slug}/${id}`);
  }
  return example;
};

/**
 * One example of a showcase in a Preview and a Code tab. The preview stays
 * mounted under Code, so the example keeps its state.
 */
export const Example = Html.component({
  name: "Example",
  props: Schema.Struct({ slug: Schema.String, id: Schema.String }),
  model: Schema.Struct({ tab: ExampleTab, copyStatus: CopyStatus }),
  message: ExampleMessage,
}).make({
  init: () => ({ tab: "preview" as const, copyStatus: "idle" as const }),
  update: ($, message) => {
    switch (message._tag) {
      case "SelectedTab": {
        return $.evolve({ tab: message.value });
      }
      case "PressedCopy": {
        const example = findExample($.props);
        return $.run(
          CopyCode.make({ code: example.code }).pipe(
            Command.map((status) =>
              ExampleMessage.ChangedCopyStatus({ status }),
            ),
          ),
        );
      }
      case "ChangedCopyStatus": {
        return $.evolve({ copyStatus: message.status });
      }
    }
  },
  view: (h, model) => {
    const example = findExample(h.props);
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
        CodeBlock(h, {
          code: example.code,
          language: "typescript",
          hasLanguageLabel: false,
          width: "100%",
          container: "section",
          onCopyPress: ExampleMessage.PressedCopy(),
          copyStatus: model.copyStatus,
          xstyle: model.tab === "code" ? undefined : styles.hidden,
        })
          .attr("role", "tabpanel")
          .attr("aria-label", "Code")
          .attr("hidden", model.tab === "code" ? undefined : ""),
      ),
    );
  },
});
